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
                    text="🎁 QORBOBO olamiga kirish",
                    web_app=WebAppInfo(url=settings.WEBAPP_URL),
                )
            ]
        ]
    )

    await message.answer(
        "🎅 Ho-ho-ho! Assalomu alaykum!\n\n"
        "🎄 QORBOBO olamiga xush kelibsiz!\n"
        "🎁 Bu yerda sizni sehrli sovg‘alar "
        "va sirli tilaklar kutmoqda!",
        reply_markup=keyboard,
    )
