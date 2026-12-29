
import logging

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
logger = logging.getLogger(__name__)

WEBAPP_URL = settings.WEBAPP_URL.rstrip("/")


async def register_user(telegram_user) -> User:
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(User).where(
                User.telegram_id == telegram_user.id
            )
        )
        user = result.scalar_one_or_none()

        if user:
            user.username = telegram_user.username
            user.first_name = telegram_user.first_name or "Foydalanuvchi"
        else:
            user = User(
                telegram_id=telegram_user.id,
                username=telegram_user.username,
                first_name=telegram_user.first_name or "Foydalanuvchi",
            )
            db.add(user)

        await db.commit()
        await db.refresh(user)
        return user


def app_keyboard(url: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🎄 QORBOBO 2027 ni ochish",
                    web_app=WebAppInfo(url=url),
                )
            ]
        ]
    )


@router.message(CommandStart())
async def start_handler(message: Message):
    telegram_user = message.from_user

    if not telegram_user:
        return

    try:
        user = await register_user(telegram_user)
    except Exception:
        logger.exception("Foydalanuvchini ro‘yxatdan o‘tkazishda xato")
        await message.answer(
            "Hozircha ro‘yxatdan o‘tishda xatolik yuz berdi. "
            "Birozdan keyin qayta urinib ko‘ring."
        )
        return

    parts = (message.text or "").split(maxsplit=1)
    payload = parts[1].strip() if len(parts) > 1 else ""

    # Sovg‘a havolasi
    if payload.startswith("gift_"):
        gift_id_text = payload[5:]

        if not gift_id_text.isdigit():
            await message.answer("Bu sovg‘a havolasi noto‘g‘ri.")
            return

        gift_id = int(gift_id_text)

        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(Gift).where(Gift.id == gift_id)
            )
            gift = result.scalar_one_or_none()

            if not gift:
                await message.answer("Bu sovg‘a topilmadi.")
                return

            if gift.recipient_id is not None and gift.recipient_id != user.id:
                await message.answer(
                    "Bu sovg‘a boshqa foydalanuvchiga yuborilgan."
                )
                return

            gift.recipient_id = user.id
            await db.commit()

        await message.answer(
            "🎁 Sizga maxsus Yangi yil sovg‘asi yuborilgan!\n\n"
            "Sovg‘angiz 2027-yil 1-yanvar kuni ochiladi.",
            reply_markup=app_keyboard(f"{WEBAPP_URL}/?gift={gift_id}"),
        )
        return

    # Savollar havolasi
    if payload.startswith("questions_"):
        token = payload[len("questions_"):]

        if not token:
            await message.answer("Savollar havolasi noto‘g‘ri.")
            return

        await message.answer(
            "💌 Sizni savollarga javob berishga taklif qilishdi!",
            reply_markup=app_keyboard(
                f"{WEBAPP_URL}/?questions={token}"
            ),
        )
        return

    # Xat havolasi
    if payload.startswith("letter_"):
        token = payload[len("letter_"):]

        if not token:
            await message.answer("Xat havolasi noto‘g‘ri.")
            return

        await message.answer(
            "✉️ Sizga maxsus Yangi yil maktubi yuborildi!",
            reply_markup=app_keyboard(
                f"{WEBAPP_URL}/?letter={token}"
            ),
        )
        return

    # Oddiy /start
    await message.answer(
        "🎄 QORBOBO 2027 ga xush kelibsiz!\n\n"
        "Bu yerda yaqinlaringizga sovg‘alar, maktublar "
        "va Yangi yil tilaklarini yuborishingiz mumkin.",
        reply_markup=app_keyboard(WEBAPP_URL),
    )
