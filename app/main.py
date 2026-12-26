
import asyncio
import logging
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from aiogram import Bot, Dispatcher

from app.core.config import settings
from app.bot.handlers.router import main_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)

bot = Bot(token=settings.BOT_TOKEN)
dispatcher = Dispatcher()
dispatcher.include_router(main_router)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("Telegram bot ulanishi tekshirilmoqda...")

    # Eski webhookni o'chirish
    await bot.delete_webhook(drop_pending_updates=True)

    # Token va bot ulanishini tekshirish
    bot_info = await bot.get_me()
    logging.info(
        "Telegram bot ulandi: @%s",
        bot_info.username,
    )

    bot_task = asyncio.create_task(
        dispatcher.start_polling(bot)
    )

    def log_task_error(task):
        if task.cancelled():
            return

        error = task.exception()
        if error:
            logging.error(
                "Telegram polling xatosi: %s",
                error,
                exc_info=(type(error), error, error.__traceback__),
            )

    bot_task.add_done_callback(log_task_error)

    try:
        yield
    finally:
        bot_task.cancel()

        with suppress(asyncio.CancelledError):
            await bot_task

        await bot.session.close()


app = FastAPI(
    title="QORBOBO 2027",
    description="QORBOBO 2027 Telegram bot va Web API",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/")
async def home():
    return {
        "project": "QORBOBO 2027",
        "status": "working",
        "message": "Ho-ho-ho! Qorbobo olamiga xush kelibsiz!",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
