from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.question import Question
from app.schemas.question import QuestionCreate

router = APIRouter(
    prefix="/questions",
    tags=["Questions"],
)


@router.post("/")
async def create_question(
    question_data: QuestionCreate,
    db: AsyncSession = Depends(get_db),
):
    question = Question(
        text=question_data.text,
    )

    db.add(question)
    await db.commit()
    await db.refresh(question)

    return {
        "id": question.id,
        "text": question.text,
    }


@router.get("/{question_id}")
async def get_question(
    question_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Question).where(
            Question.id == question_id
        )
    )

    question = result.scalar_one_or_none()

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found",
        )

    return {
        "id": question.id,
        "text": question.text,
    }
