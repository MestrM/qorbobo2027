
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.gift import Gift
from app.schemas.gift import GiftCreate


router = APIRouter(prefix="/gifts", tags=["Gifts"])

TASHKENT = ZoneInfo("Asia/Tashkent")
UNLOCK_TIME = datetime(2027, 1, 1, 0, 0, tzinfo=TASHKENT)

BOT_USERNAME = "Qorbobo2027_OfficialBot"


def gifts_are_unlocked():
    return datetime.now(TASHKENT) >= UNLOCK_TIME


@router.post("/")
async def create_gift(
    data: GiftCreate,
    db: AsyncSession = Depends(get_db),
):
    gift = Gift(
        sender_name=data.sender_name.strip(),
        recipient_name=(
            data.recipient_name.strip()
            if data.recipient_name else None
        ),
        title=data.title.strip(),
        message=data.message.strip(),
        box_color=data.box_color,
        ribbon_color=data.ribbon_color,
        sticker=data.sticker,
    )

    db.add(gift)
    await db.commit()
    await db.refresh(gift)

    bot_link = (
        f"https://t.me/{BOT_USERNAME}"
        f"?start=gift_{gift.id}"
    )

    return {
        "success": True,
        "id": gift.id,
        "share_url": bot_link,
        "sender_name": gift.sender_name,
        "title": gift.title,
        "created_at": gift.created_at,
    }


@router.get("/{gift_id}")
async def get_gift(
    gift_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Gift).where(Gift.id == gift_id)
    )
    gift = result.scalar_one_or_none()

    if gift is None:
        raise HTTPException(404, "Sovg'a topilmadi.")

    unlocked = gifts_are_unlocked()

    return {
        "id": gift.id,
        "sender_name": gift.sender_name,
        "recipient_name": gift.recipient_name,
        "title": gift.title,
        "created_at": gift.created_at,
        "is_opened": unlocked,
        "message": gift.message if unlocked else None,
        "box_color": gift.box_color,
        "ribbon_color": gift.ribbon_color,
        "sticker": gift.sticker,
        "unlock_message": (
            None if unlocked
            else "Sovg'a 2027-yil 1-yanvar 00:00 da ochiladi."
        ),
    }
