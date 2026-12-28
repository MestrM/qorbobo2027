
"""QORBOBO 2027 Telegram botini mustaqil ishga tushirish."""

import asyncio
import logging

from app.bot.loader import bot, dispatcher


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
