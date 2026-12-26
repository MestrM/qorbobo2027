from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.custom_question import CustomQuestion
from app.models.user import User

router = APIRouter(
    prefix="/custom-questions",
    tags=["Custom Questions"],
)


class CustomQuestionCreate(BaseModel):
    owner_id: int
    text: str = Field(min_length=3, max_length=1000)


@router.post("/")
async def create_custom_question(
    question_data: CustomQuestionCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == question_data.owner_id)
    )
    owner = result.scalar_one_or_none()

    if owner is None:
        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    question = CustomQuestion(
        owner_id=question_data.owner_id,
        text=question_data.text,
    )

    db.add(question)
    await db.commit()
    await db.refresh(question)

    return {
        "id": question.id,
        "owner_id": question.owner_id,
        "text": question.text,
        "created_at": question.created_at,
    }


@router.get("/{owner_id}")
async def get_custom_questions(
    owner_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(CustomQuestion)
        .where(CustomQuestion.owner_id == owner_id)
        .order_by(CustomQuestion.created_at.desc())
    )

    questions = result.scalars().all()

    return [
        {
            "id": question.id,
            "text": question.text,
            "created_at": question.created_at,
        }
        for question in questions
    ]
