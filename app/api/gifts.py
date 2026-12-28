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


def gifts_are_unlocked() -> bool:
    return datetime.now(TASHKENT) >= UNLOCK_TIME


@router.post("/")
async def create_gift(
    gift_data: GiftCreate,
    db: AsyncSession = Depends(get_db),
):
    gift = Gift(
        sender_name=gift_data.sender_name,
        recipient_name=gift_data.recipient_name,
        title=gift_data.title,
        message=gift_data.message,
        box_color=gift_data.box_color,
        ribbon_color=gift_data.ribbon_color,
        sticker=gift_data.sticker,
    )

    db.add(gift)
    await db.commit()
    await db.refresh(gift)

    return {
        "id": gift.id,
        "sender_name": gift.sender_name,
        "title": gift.title,
        "created_at": gift.created_at,
        "is_opened": gift.is_opened,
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
        raise HTTPException(status_code=404, detail="Gift not found")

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
    }
