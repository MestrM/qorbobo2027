from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.gift import Gift
from app.services.unlock import is_gifts_unlocked


async def create_gift(
    db: AsyncSession,
    sender_id: int,
    recipient_id: int,
    title: str,
    message: str,
    box_color: str = "red",
    ribbon_color: str = "gold",
    sticker: str | None = None,
) -> Gift:
    gift = Gift(
        sender_id=sender_id,
        recipient_id=recipient_id,
        title=title,
        message=message,
        box_color=box_color,
        ribbon_color=ribbon_color,
        sticker=sticker,
    )

    db.add(gift)
    await db.commit()
    await db.refresh(gift)

    return gift


async def get_received_gifts(
    db: AsyncSession,
    recipient_id: int,
) -> list[Gift]:
    result = await db.execute(
        select(Gift)
        .where(Gift.recipient_id == recipient_id)
        .order_by(Gift.created_at.desc())
    )
    return list(result.scalars().all())


async def get_gift_content(
    db: AsyncSession,
    gift_id: int,
    recipient_id: int,
) -> str | None:
    result = await db.execute(
        select(Gift).where(
            Gift.id == gift_id,
            Gift.recipient_id == recipient_id,
        )
    )
    gift = result.scalar_one_or_none()

    if gift is None or not is_gifts_unlocked():
        return None

    return gift.message
