from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.sack import SackGift
from app.services.unlock import is_gifts_unlocked


async def create_sack_gift(
    db: AsyncSession,
    sender_id: int,
    sender_name: str,
    message: str,
    decoration: str | None = None,
) -> SackGift:
    gift = SackGift(
        sender_id=sender_id,
        sender_name=sender_name,
        message=message,
        decoration=decoration,
    )

    db.add(gift)
    await db.commit()
    await db.refresh(gift)

    return gift


async def get_sack_gifts(
    db: AsyncSession,
) -> list[SackGift]:
    result = await db.execute(
        select(SackGift).order_by(SackGift.created_at.desc())
    )
    return list(result.scalars().all())


async def get_sack_gift_content(
    db: AsyncSession,
    gift_id: int,
) -> str | None:
    result = await db.execute(
        select(SackGift).where(SackGift.id == gift_id)
    )
    gift = result.scalar_one_or_none()

    if gift is None:
        return None

    if not is_gifts_unlocked():
        return None

    return gift.message
