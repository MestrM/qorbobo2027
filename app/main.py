
"""QORBOBO 2027 FastAPI va Telegram Mini App serveri."""

import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.bot.loader import bot, dispatcher
from app.models import init_db

from app.api.users import router as users_router
from app.api.wishes import router as wishes_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"


@asynccontextmanager
async def lifespan(app: FastAPI):
    bot_task = None

    try:
        logging.info("Ma'lumotlar bazasi yangilanmoqda...")

        await init_db()

        logging.info("Ma'lumotlar bazasi tayyor!")
        logging.info("Telegram bot ulanishi tekshirilmoqda...")

        await bot.delete_webhook(drop_pending_updates=False)

        bot_info = await bot.get_me()

        logging.info(
            "Telegram bot ulandi: @%s",
            bot_info.username,
        )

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
                logging.exception("Telegram pollingni to'xtatishda xatolik.")

        await bot.session.close()

        logging.info("Telegram bot sessiyasi yopildi.")


app = FastAPI(
    title="QORBOBO 2027",
    description="QORBOBO 2027 Telegram Mini App API",
    version="1.0.0",
    lifespan=lifespan,
)


# API routerlar
app.include_router(users_router, prefix="/api")
app.include_router(wishes_router, prefix="/api")


# Web fayllar mavjudligini tekshirish
if not WEB_DIR.is_dir():
    raise RuntimeError(
        f"Web papkasi topilmadi: {WEB_DIR}"
    )

if not (WEB_DIR / "index.html").is_file():
    raise RuntimeError(
        f"index.html topilmadi: {WEB_DIR / 'index.html'}"
    )


# Statik fayllar
app.mount(
    "/static",
    StaticFiles(directory=str(WEB_DIR)),
    name="static",
)


@app.get("/")
async def home():
    return FileResponse(str(WEB_DIR / "index.html"))


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "app": "QORBOBO 2027",
    }
