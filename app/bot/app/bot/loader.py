
"""QORBOBO 2027 Telegram bot va dispatcher."""

from aiogram import Bot, Dispatcher

from app.core.config import settings
from app.bot.handlers.router import main_router


# Botning yagona nusxasi
bot = Bot(token=settings.BOT_TOKEN)

# Dispatcherning yagona nusxasi
dispatcher = Dispatcher()

# Asosiy handlerlarni ulash
dispatcher.include_router(main_router)
