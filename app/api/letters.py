from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.gift import Gift
from app.models.letter import GiftLetter

router = APIRouter(
    prefix="/letters",
    tags=["Gift Letters"],
)


class GiftLetterCreate(BaseModel):
    gift_id: int
    content: str = Field(min_length=1, max_length=5000)
    paper_style: str = Field(default="festive", max_length=50)
    background_color: str = Field(default="cream", max_length=50)
    font_style: str = Field(default="classic", max_length=50)
    text_color: str = Field(default="dark", max_length=50)
    wax_seal: str | None = Field(default=None, max_length=100)


@router.post("/")
async def create_letter(
    letter_data: GiftLetterCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Gift).where(Gift.id == letter_data.gift_id)
    )
    gift = result.scalar_one_or_none()

    if gift is None:
        raise HTTPException(
            status_code=404,
            detail="Gift not found",
        )

    letter = GiftLetter(**letter_data.model_dump())

    db.add(letter)
    await db.commit()
    await db.refresh(letter)

    return {
        "id": letter.id,
        "gift_id": letter.gift_id,
        "content": letter.content,
        "paper_style": letter.paper_style,
        "background_color": letter.background_color,
        "font_style": letter.font_style,
        "text_color": letter.text_color,
        "wax_seal": letter.wax_seal,
        "created_at": letter.created_at,
    }
