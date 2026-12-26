from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_db
from app.models.question import Question, Answer
from app.schemas.question import AnswerCreate

router = APIRouter(
    prefix="/answers",
    tags=["Answers"],
)


@router.post("/")
async def create_answer(
    answer_data: AnswerCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Question).where(
            Question.id == answer_data.question_id
        )
    )

    question = result.scalar_one_or_none()

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found",
        )

    answer = Answer(
        question_id=answer_data.question_id,
        answer_text=answer_data.answer_text,
        responder_name=answer_data.responder_name,
    )

    db.add(answer)
    await db.commit()
    await db.refresh(answer)

    return {
        "id": answer.id,
        "question_id": answer.question_id,
        "responder_name": answer.responder_name,
        "answer_text": answer.answer_text,
        "created_at": answer.created_at,
    }
