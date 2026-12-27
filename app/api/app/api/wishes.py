
from pydantic import BaseModel, Field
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


router = APIRouter(prefix="/wishes", tags=["Wishes"])


class WishCreate(BaseModel):
    recipient_code: str = Field(min_length=8, max_length=8)
    message: str = Field(min_length=1, max_length=2000)


@router.post("/send")
async def send_wish(
    data: WishCreate,
    authorization: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    # Telegram foydalanuvchisini tekshirish
    if not authorization.startswith("tma "):
        raise HTTPException(status_code=401, detail="Autentifikatsiya kerak")

    telegram_user = verify_telegram_init_data(authorization[4:])

    result = await db.execute(
        select(User).where(User.telegram_id == telegram_user["id"])
    )
    sender = result.scalar_one_or_none()

    if sender is None:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")

    # Qabul qiluvchini maxsus kod orqali topish
    result = await db.execute(
        select(User).where(
            User.user_code == data.recipient_code.strip().upper()
        )
    )
    recipient = result.scalar_one_or_none()

    if recipient is None:
        raise HTTPException(status_code=404, detail="Kod topilmadi")

    if sender.id == recipient.id:
        raise HTTPException(
            status_code=400,
            detail="O'zingizga tilak yubora olmaysiz",
        )

    # Tilakni bazaga saqlash
    wish = Wish(
        sender_id=sender.id,
        recipient_id=recipient.id,
        message=data.message.strip(),
    )

    db.add(wish)
    await db.commit()
    await db.refresh(wish)

    # Qabul qiluvchiga Telegram orqali xabar yuborish
    sender_name = sender.first_name or sender.username or "Foydalanuvchi"

    bot = Bot(token=settings.BOT_TOKEN)
    notification_sent = False

    try:
        await bot.send_message(
            chat_id=recipient.telegram_id,
            text=(
                f"🎄 Sizga yangi tilak keldi!\n\n"
                f"👤 Kimdan: {sender_name}\n\n"
                f"💌 Tilak:\n{data.message.strip()}"
            ),
        )
        notification_sent = True

    except TelegramAPIError:
        notification_sent = False

    finally:
        await bot.session.close()

    return {
        "success": True,
        "wish_id": wish.id,
        "notification_sent": notification_sent,
        "message": (
            "Tilak yuborildi!"
            if notification_sent
            else "Tilak saqlandi, lekin Telegram xabari yetkazilmadi."
        ),
    }
