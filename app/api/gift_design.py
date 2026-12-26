from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.gift import Gift
from app.models.gift_design import GiftDesign

router = APIRouter(
    prefix="/gift-designs",
    tags=["Gift Designs"],
)


class GiftDesignCreate(BaseModel):
    gift_id: int
    box_shape: str = Field(default="classic", max_length=50)
    box_color: str = Field(default="red", max_length=50)
    lid_style: str = Field(default="standard", max_length=50)
    pattern: str | None = Field(default=None, max_length=100)
    ribbon_color: str = Field(default="gold", max_length=50)
    decoration: str | None = Field(default=None, max_length=200)
    label_text: str | None = Field(default=None, max_length=150)


@router.post("/")
async def create_gift_design(
    design_data: GiftDesignCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Gift).where(Gift.id == design_data.gift_id)
    )
    gift = result.scalar_one_or_none()

    if gift is None:
        raise HTTPException(
            status_code=404,
            detail="Gift not found",
        )

    design = GiftDesign(**design_data.model_dump())

    db.add(design)
    await db.commit()
    await db.refresh(design)

    return {
        "id": design.id,
        "gift_id": design.gift_id,
        "box_shape": design.box_shape,
        "box_color": design.box_color,
        "lid_style": design.lid_style,
        "pattern": design.pattern,
        "ribbon_color": design.ribbon_color,
        "decoration": design.decoration,
        "label_text": design.label_text,
    }
