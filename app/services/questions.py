from sqlalchemy import select

from app.database.connection import AsyncSessionLocal
from app.models.question import Question, Answer


async def create_question(owner_id: int, text: str):
    async with AsyncSessionLocal() as session:
        question = Question(
            owner_id=owner_id,
            text=text,
        )

        session.add(question)
        await session.commit()
        await session.refresh(question)

        return question


async def get_question_answers(question_id: int):
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(Answer).where(
                Answer.question_id == question_id
            )
        )

        return result.scalars().all()
