
"""QORBOBO 2027 Telegram botining asosiy moduli."""

import asyncio
import logging

from aiogram import Bot, Dispatcher

from app.core.config import settings
from app.bot.handlers.router import main_router


# Bot va Dispatcher yagona nusxada yaratiladi.
bot = Bot(token=settings.BOT_TOKEN)
dispatcher = Dispatcher()

# Asosiy router ulanadi.
dispatcher.include_router(main_router)


async def main():
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(levelname)s - %(message)s",
    )

    try:
        await bot.delete_webhook(drop_pending_updates=False)
        await dispatcher.start_polling(bot)
    finally:
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
