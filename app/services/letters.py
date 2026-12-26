from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.letter import GiftLetter
from app.models.gift import Gift
from app.services.unlock import is_gifts_unlocked


async def create_letter(
    db: AsyncSession,
    gift_id: int,
    content: str,
    paper_style: str = "classic",
    background_color: str = "cream",
    font_style: str = "classic",
    text_color: str = "dark",
    wax_seal: str | None = None,
) -> GiftLetter:
    result = await db.execute(
        select(Gift).where(Gift.id == gift_id)
    )
    gift = result.scalar_one_or_none()

    if gift is None:
        raise ValueError("Sovg'a topilmadi.")

    letter = GiftLetter(
        gift_id=gift_id,
        content=content,
        paper_style=paper_style,
        background_color=background_color,
        font_style=font_style,
        text_color=text_color,
        wax_seal=wax_seal,
    )

    db.add(letter)
    await db.commit()
    await db.refresh(letter)

    return letter


async def get_letter_content(
    db: AsyncSession,
    gift_id: int,
) -> str | None:
    result = await db.execute(
        select(GiftLetter).where(
            GiftLetter.gift_id == gift_id
        )
    )
    letter = result.scalar_one_or_none()

    if letter is None or not is_gifts_unlocked():
        return None

    return letter.content
