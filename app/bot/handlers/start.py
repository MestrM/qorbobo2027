
from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
)

from app.core.config import settings

router = Router()


@router.message(CommandStart())
async def start_handler(message: Message):
    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🎁 Mini App'ni ochish",
                    web_app=WebAppInfo(url=settings.WEBAPP_URL),
                )
            ]
        ]
    )

    await message.answer(
        "🎅 Ho-ho-ho! Assalomu alaykum!\n\n"
        "🎄 QORBOBO olamiga xush kelibsiz!\n"
        "🎁 Bu yerda sizni sehrli sovg'alar "
        "va sirli tilaklar kutmoqda!\n\n"
        "✨ Sehrli olamga kirish uchun tugmani bosing!",
        reply_markup=keyboard,
    )
