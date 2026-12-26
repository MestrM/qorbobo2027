from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.question_category import QuestionCategory

router = APIRouter(
    prefix="/categories",
    tags=["Question Categories"],
)


@router.get("/")
async def get_categories(
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(QuestionCategory).order_by(
            QuestionCategory.id
        )
    )

    categories = result.scalars().all()

    return [
        {
            "id": category.id,
            "name": category.name,
            "emoji": category.emoji,
            "description": category.description,
        }
        for category in categories
    ]
