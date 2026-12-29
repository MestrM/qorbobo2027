
import hashlib
import hmac
import json
import logging
import secrets
import time

from pathlib import Path
from urllib.parse import parse_qsl

from fastapi import (
    APIRouter,
    Depends,
    Header,
    HTTPException,
    UploadFile,
    File,
    Form,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.connection import get_db
from app.models.letter import Letter
from app.models.user import User


router = APIRouter(
    prefix="/api/letters",
    tags=["Letters"],
)

logger = logging.getLogger(__name__)

BOT_USERNAME = "Qorbobo2027_OfficialBot"

WEB_DIR = Path(__file__).resolve().parents[2] / "web"
UPLOAD_DIR = WEB_DIR / "uploads" / "letters"

MAX_FILE_SIZE = 8 * 1024 * 1024

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}

# Frontenddagi LETTER_PAPERS bilan mos.
ALLOWED_PAPERS = {
    "winter",
    "fairytale",
    "snowqueen",
    "enchanted",
    "starlight",
    "golden",
}

ALLOWED_FONTS = {
    "elegant",
    "classic",
    "handwriting",
    "modern",
    "book",
    "soft",
}


def validate_file_signature(content: bytes, content_type: str) -> bool:
    if content_type == "image/jpeg":
        return content.startswith(b"\xff\xd8\xff")

    if content_type == "image/png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")

    if content_type == "image/gif":
        return content.startswith((b"GIF87a", b"GIF89a"))

    if content_type == "image/webp":
        return (
            len(content) >= 12
            and content.startswith(b"RIFF")
            and content[8:12] == b"WEBP"
        )

    return False


def validate_telegram_data(init_data: str) -> dict:
    if not init_data:
        raise HTTPException(
            status_code=401,
            detail="Telegram orqali kirish talab qilinadi.",
        )

    try:
        parsed = dict(
            parse_qsl(init_data, keep_blank_values=True)
        )

        received_hash = parsed.pop("hash", None)

        if not received_hash:
            raise ValueError("Hash topilmadi")

        auth_date = int(parsed.get("auth_date", "0"))
        current_time = time.time()

        if (
            auth_date <= 0
            or current_time - auth_date > 86400
            or auth_date > current_time + 60
        ):
            raise ValueError("Telegram sessiyasi eskirgan")

        data_check_string = "\n".join(
            f"{key}={value}"
            for key, value in sorted(parsed.items())
        )

        secret_key = hmac.new(
            b"WebAppData",
            settings.BOT_TOKEN.encode(),
            hashlib.sha256,
        ).digest()

        calculated_hash = hmac.new(
            secret_key,
            data_check_string.encode(),
            hashlib.sha256,
        ).hexdigest()

        if not hmac.compare_digest(
            calculated_hash,
            received_hash,
        ):
            raise ValueError("Telegram imzosi noto‘g‘ri")

        user_data = json.loads(
            parsed.get("user", "{}")
        )

        if not user_data.get("id"):
            raise ValueError("Foydalanuvchi topilmadi")

        return user_data

    except HTTPException:
        raise

    except Exception:
        logger.warning(
            "Telegram initData tekshiruvidan o'tmadi."
        )

        raise HTTPException(
            status_code=401,
            detail="Telegram ma'lumotlarini tekshirib bo‘lmadi.",
        )


async def get_current_user(
    authorization: str = Header(
        default="",
        alias="Authorization",
    ),
    tma_header: str = Header(
        default="",
        alias="tma",
    ),
    db: AsyncSession = Depends(get_db),
) -> User:

    # Frontend yuboradigan Authorization: tma ... formatini qabul qilish.
    # Eski tma sarlavhasi ham moslik uchun saqlanadi.
    init_data = ""

    if authorization:
        scheme, separator, credentials = authorization.partition(" ")

        if separator and scheme.lower() == "tma":
            init_data = credentials.strip()

    if not init_data and tma_header:
        init_data = tma_header.strip()

    telegram_user = validate_telegram_data(init_data)

    result = await db.execute(
        select(User).where(
            User.telegram_id == telegram_user["id"]
        )
    )

    user = result.scalar_one_or_none()

    if not user:
        user = User(
            telegram_id=telegram_user["id"],
            username=telegram_user.get("username"),
            first_name=(
                telegram_user.get("first_name")
                or "Foydalanuvchi"
            ),
        )

        db.add(user)

        try:
            await db.commit()
            await db.refresh(user)

        except Exception:
            await db.rollback()

            logger.exception(
                "Foydalanuvchini saqlashda xatolik."
            )

            raise HTTPException(
                status_code=500,
                detail="Foydalanuvchini ro‘yxatdan o‘tkazib bo‘lmadi.",
            )

    return user


@router.post("/")
async def create_letter(
    sender_name: str = Form(...),
    recipient_name: str = Form(""),
    title: str = Form(...),
    message: str = Form(...),
    paper: str = Form("winter"),
    font: str = Form("elegant"),
    media: UploadFile | None = File(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):

    sender_name = sender_name.strip()
    recipient_name = recipient_name.strip()
    title = title.strip()
    message = message.strip()

    if not sender_name or not title or not message:
        raise HTTPException(
            status_code=400,
            detail="Ism, sarlavha va maktub matnini kiriting.",
        )

    if len(sender_name) > 100:
        raise HTTPException(
            status_code=400,
            detail="Ism 100 ta belgidan oshmasligi kerak.",
        )

    if len(recipient_name) > 100 or len(title) > 200:
        raise HTTPException(
            status_code=400,
            detail="Qabul qiluvchi ismi yoki sarlavha juda uzun.",
        )

    if len(message) > 10000:
        raise HTTPException(
            status_code=400,
            detail="Xat matni 10000 ta belgidan oshmasligi kerak.",
        )

    if paper not in ALLOWED_PAPERS:
        paper = "fairytale"

    if font not in ALLOWED_FONTS:
        font = "handwriting"

    media_url = None
    saved_file = None

    if media and media.filename:
        content_type = (media.content_type or "").lower()

        if content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Faqat JPG, PNG, WEBP yoki GIF fayl yuklash mumkin.",
            )

        content = await media.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail="Fayl hajmi 8 MB dan oshmasligi kerak.",
            )

        if not validate_file_signature(content, content_type):
            raise HTTPException(
                status_code=400,
                detail="Yuklangan fayl haqiqiy rasm formatida emas.",
            )

        UPLOAD_DIR.mkdir(
            parents=True,
            exist_ok=True,
        )

        extension = ALLOWED_TYPES[content_type]
        filename = f"{secrets.token_hex(16)}{extension}"

        saved_file = UPLOAD_DIR / filename

        try:
            with open(saved_file, "wb") as uploaded_file:
                uploaded_file.write(content)

            media_url = f"/static/uploads/letters/{filename}"

        except OSError:
            logger.exception("Xat rasmi saqlanmadi.")

            raise HTTPException(
                status_code=500,
                detail="Rasmni saqlashda xatolik yuz berdi.",
            )

    share_token = secrets.token_urlsafe(32)

    letter = Letter(
        sender_id=current_user.id,
        sender_name=sender_name or current_user.first_name or "Anonim",
        recipient_name=recipient_name,
        title=title,
        message=message,
        paper=paper,
        font=font,
        media_url=media_url,
        share_token=share_token,
    )

    try:
        db.add(letter)
        await db.commit()
        await db.refresh(letter)

    except Exception:
        await db.rollback()

        if saved_file and saved_file.exists():
            saved_file.unlink(missing_ok=True)

        logger.exception("Xatni bazaga saqlashda xatolik.")

        raise HTTPException(
            status_code=500,
            detail="Xatni saqlashda xatolik yuz berdi.",
        )

    share_url = (
        f"https://t.me/{BOT_USERNAME}"
        f"?start=letter_{share_token}"
    )

    return {
        "success": True,
        "letter_id": letter.id,
        "share_token": share_token,
        "share_url": share_url,
        "message": "Xat muvaffaqiyatli yaratildi!",
    }


@router.get("/{share_token}")
async def get_letter(
    share_token: str,
    db: AsyncSession = Depends(get_db),
):

    result = await db.execute(
        select(Letter).where(
            Letter.share_token == share_token
        )
    )

    letter = result.scalar_one_or_none()

    if not letter:
        raise HTTPException(
            status_code=404,
            detail="Xat topilmadi.",
        )

    return {
        "success": True,
        "id": letter.id,
        "sender_name": letter.sender_name,
        "recipient_name": letter.recipient_name,
        "title": letter.title,
        "message": letter.message,
        "paper": letter.paper,
        "font": letter.font,
        "media_url": letter.media_url,
        "created_at": letter.created_at.isoformat(),
    }
