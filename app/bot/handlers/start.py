
from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
)
from sqlalchemy import select

from app.core.config import settings
from app.database.connection import AsyncSessionLocal
from app.models.user import User
from app.models.gift import Gift

router = Router()


def get_app_url(gift_id: int | None = None) -> str:
    base_url = settings.WEBAPP_URL.rstrip("/")
    if gift_id is not None:
        return f"{base_url}/?gift={gift_id}"
    return base_url


@router.message(CommandStart())
async def start_handler(message: Message):
    telegram_user = message.from_user

    if telegram_user is None:
        await message.answer("Telegram foydalanuvchisini aniqlab bo‘lmadi.")
        return

    parts = (message.text or "").split(maxsplit=1)
    payload = parts[1].strip() if len(parts) > 1 else ""

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(User).where(
                User.telegram_id == telegram_user.id
            )
        )
        user = result.scalar_one_or_none()

        if user is None:
            user = User(
                telegram_id=telegram_user.id,
                username=telegram_user.username,
                first_name=telegram_user.first_name or "Foydalanuvchi",
            )
            db.add(user)
            await db.flush()
        else:
            user.username = telegram_user.username
            user.first_name = telegram_user.first_name or user.first_name

        # Sovg‘a havolasi orqali kirish: /start gift_123
        if payload.startswith("gift_"):
            try:
                gift_id = int(payload.removeprefix("gift_"))
            except ValueError:
                await db.rollback()
                await message.answer("Sovg‘a havolasi noto‘g‘ri.")
                return

            gift_result = await db.execute(
                select(Gift).where(Gift.id == gift_id)
            )
            gift = gift_result.scalar_one_or_none()

            if gift is None:
                await db.rollback()
                await message.answer("Afsus, bu sovg‘a topilmadi.")
                return

            if gift.recipient_id is not None and gift.recipient_id != user.id:
                await db.rollback()
                await message.answer(
                    "Bu sovg‘a boshqa foydalanuvchiga biriktirilgan."
                )
                return

            gift.recipient_id = user.id
            await db.commit()

            keyboard = InlineKeyboardMarkup(
                inline_keyboard=[
                    [
                        InlineKeyboardButton(
                            text="🎁 Sovg‘ani ochish",
                            web_app=WebAppInfo(
                                url=get_app_url(gift.id)
                            ),
                        )
                    ]
                ]
            )

            await message.answer(
                "🎄 Sizga yangi yil sovg‘asi keldi!\n\n"
                "✨ Sovg‘ani ko‘rish uchun quyidagi tugmani bosing.\n"
                "🎅 Sovg‘a 2027-yil 1-yanvar soat 00:00 da ochiladi.",
                reply_markup=keyboard,
            )
            return

        await db.commit()

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🎁 Mini App'ni ochish",
                    web_app=WebAppInfo(url=get_app_url()),
                )
            ]
        ]
    )

    await message.answer(
        "🎅 Ho-ho-ho! Assalomu alaykum!\n\n"
        "🎄 QORBOBO olamiga xush kelibsiz!\n"
        "🎁 Bu yerda sizni sehrli sovg‘alar va sirli tilaklar kutmoqda!\n\n"
        "✨ Sehrli olamga kirish uchun tugmani bosing!",
        reply_markup=keyboard,
    )
