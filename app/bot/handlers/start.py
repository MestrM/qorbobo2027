
from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import Message

router = Router()

@router.message(CommandStart())
async def start_handler(message: Message):
    await message.answer(
        "🎅 Ho-ho-ho! Assalomu alaykum!\n\n"
        "🎄 QORBOBO olamiga xush kelibsiz!\n"
        "🎁 Bu yerda sizni sehrli sovg‘alar "
        "va sirli tilaklar kutmoqda!"
    )
