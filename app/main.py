
"""QORBOBO 2027 — FastAPI va Telegram Mini App serveri."""

import asyncio
import logging

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.bot.main import bot, dispatcher
from app.models import init_db

from app.api.users import router as users_router
from app.api.wishes import router as wishes_router
from app.api.gifts import router as gifts_router
from app.api.questions import router as questions_router

from app.api.letters import router as letters_router


# LOGGING
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"
STATIC_DIR = WEB_DIR 


@asynccontextmanager
async def lifespan(app: FastAPI):
    bot_task = None

    try:
        # Ma'lumotlar bazasini tayyorlash
        logging.info("Ma'lumotlar bazasi yangilanmoqda...")
        await init_db()
        logging.info("Ma'lumotlar bazasi tayyor!")

        # Telegram botni tekshirish
        logging.info("Telegram bot ulanishi tekshirilmoqda...")

        await bot.delete_webhook(drop_pending_updates=False)

        bot_info = await bot.get_me()

        logging.info(
            "Telegram bot ulandi: @%s",
            bot_info.username,
        )

        # Bot polling
        bot_task = asyncio.create_task(
            dispatcher.start_polling(
                bot,
                close_bot_session=False,
            )
        )

        logging.info("Telegram bot polling rejimida ishga tushirildi.")

        yield

    finally:
        logging.info("Ilova to'xtatilmoqda...")

        if bot_task is not None and not bot_task.done():
            bot_task.cancel()

            try:
                await bot_task

            except asyncio.CancelledError:
                logging.info("Telegram polling to'xtatildi.")

            except Exception:
                logging.exception(
                    "Telegram pollingni to'xtatishda xatolik."
                )

        await bot.session.close()


# FASTAPI
app = FastAPI(
    title="QORBOBO 2027",
    description="QORBOBO 2027 Telegram Mini App API",
    version="1.0.0",
    lifespan=lifespan,
)


# API ROUTERS
app.include_router(users_router, prefix="/api")
app.include_router(wishes_router, prefix="/api")
app.include_router(gifts_router, prefix="/api")
app.include_router(questions_router, prefix="/api")

app.include_router(letters_router)


# STATIC FILES
if STATIC_DIR.exists():
    app.mount(
        "/static",
        StaticFiles(directory=str(STATIC_DIR)),
        name="static",
    )


# MINI APP HOME
@app.get("/")
async def home():
    index_file = WEB_DIR / "index.html"

    if not index_file.exists():
        return {
            "success": False,
            "message": "Mini App index.html fayli topilmadi.",
        }

    return FileResponse(index_file)


# HEALTH CHECK
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "app": "QORBOBO 2027",
        "version": "1.0.0",
    }
