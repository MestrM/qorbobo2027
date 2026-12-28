import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.bot.main import bot, dispatcher
from app.models import init_db

from app.api.users import router as users_router
from app.api.wishes import router as wishes_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("Ma'lumotlar bazasi yangilanmoqda...")

    await init_db()

    logging.info("Ma'lumotlar bazasi tayyor!")
    logging.info("Telegram bot ulanishi tekshirilmoqda...")

    await bot.delete_webhook(drop_pending_updates=False)

    bot_info = await bot.get_me()

    logging.info(
        "Telegram bot ulandi: @%s",
        bot_info.username
    )

    bot_task = asyncio.create_task(
        dispatcher.start_polling(bot)
    )

    try:
        yield
    finally:
        logging.info("Telegram bot to'xtatilmoqda...")

        await dispatcher.stop_polling()

        if not bot_task.done():
            bot_task.cancel()

        try:
            await bot_task
        except asyncio.CancelledError:
            pass

        await bot.session.close()


app = FastAPI(
    title="QORBOBO 2027",
    description="QORBOBO 2027 Telegram Mini App API",
    version="1.0.0",
    lifespan=lifespan
)


# API routerlar
app.include_router(users_router, prefix="/api")
app.include_router(wishes_router, prefix="/api")


# Statik fayllar
app.mount(
    "/static",
    StaticFiles(directory="web"),
    name="static"
)


@app.get("/")
async def home():
    return FileResponse("web/index.html")


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "app": "QORBOBO 2027"
    }
