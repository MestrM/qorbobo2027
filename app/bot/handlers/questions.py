from aiogram import Router
from aiogram.types import Message
from aiogram.filters import Command

questions_router = Router()


@questions_router.message(Command("questions"))
async def show_questions(message: Message):
    await message.answer(
        "🎄 QORBOBO savollar bo‘limi!\n\n"
        "Bu yerda do‘stlaringiz sizga javob yozishlari mumkin.\n"
        "Savollar va javoblar Mini App orqali boshqariladi."
    )
