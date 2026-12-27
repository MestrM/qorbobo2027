
import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from aiogram import Bot, Dispatcher


from app.core.config import settings
from app.bot.handlers.router import main_router
from app.database.init_db import init_db
from app.api.users import router as users_router
from app.api.wishes import router as wishes_router
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"

bot = Bot(token=settings.BOT_TOKEN)
dispatcher = Dispatcher()
dispatcher.include_router(main_router)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("Telegram bot ulanishi tekshirilmoqda...")
logging.info("Ma'lumotlar bazasi yangilanmoqda...")
await init_db()
logging.info("Ma'lumotlar bazasi tayyor!")
    await bot.delete_webhook(drop_pending_updates=False)

    bot_info = await bot.get_me()
    logging.info("Telegram bot ulandi: @%s", bot_info.username)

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
app.include_router(users_router, prefix="/api")
app.include_router(wishes_router, prefix="/api")
app.mount(
    "/static",
    StaticFiles(directory=WEB_DIR),
    name="static",
)


@app.get("/")
async def home():
    return FileResponse(WEB_DIR / "index.html")


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
