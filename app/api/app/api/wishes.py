
import logging

from pydantic import BaseModel, Field, field_validator
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aiogram import Bot
from aiogram.exceptions import TelegramAPIError

from app.core.config import settings
from app.database.connection import get_db
from app.models.user import User
from app.models.wish import Wish
from app.api.users import verify_telegram_init_data


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/wishes", tags=["Wishes"])


class WishCreate(BaseModel):
    recipient_code: str = Field(min_length=8, max_length=8)
    message: str = Field(min_length=1, max_length=2000)

    @field_validator("recipient_code")
    @classmethod
    def validate_recipient_code(cls, value):
        return value.strip().upper()

    @field_validator("message")
    @classmethod
    def validate_message(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Tilak matni bo'sh bo'lmasligi kerak")

        return value


@router.post("/send")
async def send_wish(
    data: WishCreate,
    authorization: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    # Telegram autentifikatsiyasi
    if not authorization.startswith("tma "):
        raise HTTPException(
            status_code=401,
            detail="Telegram autentifikatsiyasi talab qilinadi",
        )

    telegram_user = verify_telegram_init_data(
        authorization[4:]
    )

    # Yuboruvchini aniqlash
    result = await db.execute(
        select(User).where(
            User.telegram_id == telegram_user["id"]
        )
    )
    sender = result.scalar_one_or_none()

    if sender is None:
        raise HTTPException(
            status_code=404,
            detail="Foydalanuvchi topilmadi",
        )

    # Qabul qiluvchini maxsus kod orqali topish
    result = await db.execute(
        select(User).where(
            User.user_code == data.recipient_code
        )
    )
    recipient = result.scalar_one_or_none()

    if recipient is None:
        raise HTTPException(
            status_code=404,
            detail="Bunday foydalanuvchi kodi topilmadi",
        )

    if sender.id == recipient.id:
        raise HTTPException(
            status_code=400,
            detail="O'zingizga tilak yubora olmaysiz",
        )

    # Tilakni bazaga saqlash
    wish = Wish(
        sender_id=sender.id,
        recipient_id=recipient.id,
        message=data.message,
    )

    db.add(wish)
    await db.commit()
    await db.refresh(wish)

    # Yuboruvchi ismini tayyorlash
    sender_name = (
        sender.first_name
        or sender.username
        or "Foydalanuvchi"
    )

    # Qabul qiluvchiga xabar yuborish
    notification_sent = False
    bot = Bot(token=settings.BOT_TOKEN)

    try:
        await bot.send_message(
            chat_id=recipient.telegram_id,
            text=(
                "🎄 Sizga yangi tilak keldi!\n\n"
                f"👤 Kimdan: {sender_name}\n\n"
                "💌 Tilak:\n"
                f"{data.message}"
            ),
        )

        notification_sent = True

    except TelegramAPIError:
        logger.exception(
            "Tilak xabari Telegram orqali yetkazilmadi"
        )

    except Exception:
        logger.exception(
            "Tilak yuborishda kutilmagan xatolik"
        )

    finally:
        await bot.session.close()

    return {
        "success": True,
        "wish_id": wish.id,
        "notification_sent": notification_sent,
        "message": (
            "Tilagingiz muvaffaqiyatli yuborildi!"
            if notification_sent
            else "Tilak saqlandi, lekin Telegram xabari yetkazilmadi."
        ),
    }
