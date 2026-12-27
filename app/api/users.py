
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.connection import get_db
from app.models.user import User

router = APIRouter(prefix="/users", tags=["Users"])


def verify_telegram_init_data(init_data: str) -> dict:
    try:
        parsed = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = parsed.pop("hash", None)

        if not received_hash:
            raise ValueError("Hash mavjud emas")

        auth_date = int(parsed.get("auth_date", "0"))
        if abs(time.time() - auth_date) > 86400:
            raise ValueError("Telegram ma'lumoti eskirgan")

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
            raise ValueError("Telegram imzosi noto'g'ri")

        user_data = json.loads(parsed["user"])
        if not user_data.get("id"):
            raise ValueError("Telegram foydalanuvchisi topilmadi")

        return user_data

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Telegram autentifikatsiyasi muvaffaqiyatsiz",
        )


@router.get("/me")
async def get_me(
    authorization: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    if not authorization.startswith("tma "):
        raise HTTPException(status_code=401, detail="Token kerak")

    telegram_user = verify_telegram_init_data(
        authorization[4:]
    )

    result = await db.execute(
        select(User).where(
            User.telegram_id == telegram_user["id"]
        )
    )
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            telegram_id=telegram_user["id"],
            username=telegram_user.get("username"),
            first_name=telegram_user.get("first_name"),
        )
        db.add(user)
    else:
        user.username = telegram_user.get("username")
        user.first_name = telegram_user.get("first_name")

    await db.commit()
    await db.refresh(user)

    return {
        "id": user.id,
        "user_code": user.user_code,
        "first_name": user.first_name,
        "username": user.username,
    }
