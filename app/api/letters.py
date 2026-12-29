
import hashlib
import hmac
import json
import logging
import secrets
import os

from pathlib import Path
from urllib.parse import parse_qsl

from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile, File, Form
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.connection import get_db
from app.models.letter import Letter
from app.models.user import User


router = APIRouter(prefix="/api/letters", tags=["Letters"])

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


def validate_telegram_data(init_data: str) -> dict:
    if not init_data:
        raise HTTPException(
            status_code=401,
            detail="Telegram orqali kirish talab qilinadi."
        )

    try:
        parsed = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = parsed.pop("hash", None)

        if not received_hash:
            raise ValueError("Hash topilmadi")

        auth_date = int(parsed.get("auth_date", "0"))

        import time
        if time.time() - auth_date > 86400 or auth_date > time.time() + 60:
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

        if not hmac.compare_digest(calculated_hash, received_hash):
            raise ValueError("Telegram imzosi noto‘g‘ri")

        user_data = json.loads(parsed.get("user", "{}"))

        if not user_data.get("id"):
            raise ValueError("Telegram foydalanuvchisi topilmadi")

        return user_data

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Telegram ma'lumotlarini tekshirib bo‘lmadi."
        )


async def get_current_user(
    tma: str = Header(default="", alias="tma"),
    db: AsyncSession = Depends(get_db),
) -> User:
    telegram_user = validate_telegram_data(tma)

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
            first_name=telegram_user.get("first_name", "Foydalanuvchi"),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    return user


@router.post("/")
async def create_letter(
    sender_name: str = Form(...),
    recipient_name: str = Form(...),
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

    if not recipient_name or not title or not message:
        raise HTTPException(
            status_code=400,
            detail="Xatning kerakli maydonlarini to‘ldiring."
        )

    if len(message) > 10000:
        raise HTTPException(
            status_code=400,
            detail="Xat matni juda uzun."
        )

    allowed_papers = {
        "winter", "vintage", "flowers",
        "gold", "christmas", "night",
    }

    allowed_fonts = {
        "elegant", "classic", "handwriting",
        "modern", "book", "soft",
    }

    if paper not in allowed_papers:
        paper = "winter"

    if font not in allowed_fonts:
        font = "elegant"

    media_url = None

    if media and media.filename:
        if media.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Faqat JPG, PNG, WEBP yoki GIF fayl yuklash mumkin."
            )

        content = await media.read()

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail="Fayl hajmi 8 MB dan oshmasligi kerak."
            )

        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

        extension = ALLOWED_TYPES[media.content_type]
        filename = f"{secrets.token_hex(16)}{extension}"
        file_path = UPLOAD_DIR / filename

        with open(file_path, "wb") as uploaded_file:
            uploaded_file.write(content)

        media_url = f"/static/uploads/letters/{filename}"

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

    db.add(letter)
    await db.commit()
    await db.refresh(letter)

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
            detail="Xat topilmadi."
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
