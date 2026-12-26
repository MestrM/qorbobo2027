from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.sack import SackGift
from app.schemas.sack import SackGiftCreate

router = APIRouter(
    prefix="/sack",
    tags=["Gift Sack"],
)

TASHKENT = ZoneInfo("Asia/Tashkent")
UNLOCK_TIME = datetime(2027, 1, 1, 0, 0, tzinfo=TASHKENT)


@router.post("/")
async def add_sack_gift(
    gift_data: SackGiftCreate,
    db: AsyncSession = Depends(get_db),
):
    gift = SackGift(
        sender_id=gift_data.sender_id,
        sender_name=gift_data.sender_name,
        message=gift_data.message,
        decoration=gift_data.decoration,
    )

    db.add(gift)
    await db.commit()
    await db.refresh(gift)

    return {
        "id": gift.id,
        "sender_name": gift.sender_name,
        "created_at": gift.created_at,
        "is_opened": False,
    }


@router.get("/")
async def get_sack_gifts(
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SackGift).order_by(SackGift.created_at.desc())
    )

    gifts = result.scalars().all()
    unlocked = datetime.now(TASHKENT) >= UNLOCK_TIME

    return [
        {
            "id": gift.id,
            "sender_name": gift.sender_name,
            "created_at": gift.created_at,
            "is_opened": unlocked,
            "message": gift.message if unlocked else None,
            "decoration": gift.decoration if unlocked else None,
        }
        for gift in gifts
    ]
