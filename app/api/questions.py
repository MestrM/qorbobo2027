
import hashlib
import hmac
import json
import logging
import secrets
from urllib.parse import parse_qsl

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.bot.main import bot
from app.database.connection import get_db
from app.models.user import User
from app.models.question import Question, Answer
from app.models.custom_question import CustomQuestion
from app.core.question_bank import QUESTION_CATEGORIES, FEATURED_QUESTIONS


router = APIRouter(prefix="/questions", tags=["Questions"])
logger = logging.getLogger(__name__)


class QuestionSetCreate(BaseModel):
    questions: list[str] = Field(min_length=1, max_length=100)
    custom_questions: list[str] = Field(default_factory=list, max_length=100)


class AnswerItem(BaseModel):
    question_id: int
    answer_text: str = Field(min_length=1, max_length=5000)


class AnswerSubmit(BaseModel):
    responder_name: str = Field(min_length=1, max_length=100)
    answers: list[AnswerItem] = Field(min_length=1, max_length=100)


def get_telegram_user(init_data: str):
    if not init_data:
        raise HTTPException(401, "Telegram ma'lumotlari topilmadi.")

    values = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = values.pop("hash", None)

    if not received_hash:
        raise HTTPException(401, "Telegram tasdiqlash ma'lumoti noto'g'ri.")

    data_check_string = "\n".join(
        f"{key}={value}" for key, value in sorted(values.items())
    )

    secret_key = hmac.new(
        b"WebAppData",
        bot.token.encode(),
        hashlib.sha256,
    ).digest()

    calculated_hash = hmac.new(
        secret_key,
        data_check_string.encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        raise HTTPException(401, "Telegram ma'lumotlari tasdiqlanmadi.")

    user_data = values.get("user")
    if not user_data:
        raise HTTPException(401, "Telegram foydalanuvchisi aniqlanmadi.")

    return json.loads(user_data)


async def get_current_user(
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    if not authorization or not authorization.startswith("tma "):
        raise HTTPException(401, "Telegram orqali kirish talab qilinadi.")

    telegram_user = get_telegram_user(authorization[4:])
    telegram_id = telegram_user.get("id")

    result = await db.execute(
        select(User).where(User.telegram_id == telegram_id)
    )
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            404,
            "Profil topilmadi. Avval botni ishga tushiring."
        )

    return user


@router.get("/bank")
async def get_question_bank():
    return {
        "featured": FEATURED_QUESTIONS,
        "categories": QUESTION_CATEGORIES,
    }


@router.post("/sets")
async def create_question_set(
    data: QuestionSetCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    cleaned_questions = []

    for question in data.questions:
        question = question.strip()
        if question and question not in cleaned_questions:
            cleaned_questions.append(question)

    if not cleaned_questions:
        raise HTTPException(400, "Kamida bitta savol tanlang.")

    token = secrets.token_urlsafe(24)

    for text in cleaned_questions:
        db.add(
            Question(
                owner_id=user.id,
                text=text,
                share_token=token,
            )
        )

    for text in data.custom_questions:
        text = text.strip()
        if text:
            db.add(CustomQuestion(owner_id=user.id, text=text))

    await db.commit()

    return {
        "success": True,
        "share_token": token,
        "share_url": f"/?questions={token}",
        "question_count": len(cleaned_questions),
    }


@router.get("/share/{token}")
async def get_shared_questions(
    token: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Question)
        .where(Question.share_token == token)
        .order_by(Question.id)
    )
    questions = result.scalars().all()

    if not questions:
        raise HTTPException(404, "Savollar havolasi topilmadi.")

    return {
        "questions": [
            {"id": q.id, "text": q.text}
            for q in questions
        ]
    }


@router.post("/share/{token}/answers")
async def submit_answers(
    token: str,
    data: AnswerSubmit,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Question).where(Question.share_token == token)
    )
    questions = result.scalars().all()

    if not questions:
        raise HTTPException(404, "Savollar havolasi topilmadi.")

    owner_id = questions[0].owner_id

    if any(q.owner_id != owner_id for q in questions):
        raise HTTPException(400, "Savollar to‘plamida xatolik bor.")

    allowed_ids = {q.id for q in questions}
    submitted_ids = set()
    saved_count = 0

    responder_name = data.responder_name.strip()

    if not responder_name:
        raise HTTPException(400, "Ismingizni kiriting.")

    for item in data.answers:
        if item.question_id not in allowed_ids:
            raise HTTPException(400, "Savollardan biri noto‘g‘ri.")

        if item.question_id in submitted_ids:
            raise HTTPException(400, "Bir savolga ikki marta javob yuborildi.")

        submitted_ids.add(item.question_id)

        answer_text = item.answer_text.strip()

        if answer_text:
            db.add(
                Answer(
                    question_id=item.question_id,
                    responder_name=responder_name,
                    answer_text=answer_text,
                    is_anonymous=False,
                )
            )
            saved_count += 1

    if saved_count == 0:
        raise HTTPException(400, "Kamida bitta javob yozing.")

    # Avval javoblarni bazaga saqlaymiz.
    await db.commit()

    # So‘ng savollar egasiga Telegram xabari yuboramiz.
    owner_result = await db.execute(
        select(User).where(User.id == owner_id)
    )
    owner = owner_result.scalar_one_or_none()

    if owner is not None:
        notification = (
            "📬 Yangi javoblar keldi!\n\n"
            f"👤 Javob bergan: {responder_name}\n"
            f"📝 Javoblar soni: {saved_count} ta\n\n"
            "🎄 QORBOBO 2027 ilovasiga kirib javoblarni ko‘rishingiz mumkin."
        )

        try:
            await bot.send_message(
                chat_id=owner.telegram_id,
                text=notification,
            )
        except Exception:
            # Xabar yuborilmasa ham bazadagi javoblar saqlanib qoladi.
            logger.exception(
                "Savol egasiga Telegram bildirishnomasi yuborilmadi."
            )

    return {
        "success": True,
        "message": "Javoblaringiz yuborildi!",
        "saved_count": saved_count,
    }


@router.get("/my")
async def get_my_question_sets(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Question)
        .where(Question.owner_id == user.id)
        .order_by(Question.created_at.desc())
    )
    questions = result.scalars().all()

    sets = {}

    for q in questions:
        key = q.share_token or f"old-{q.id}"

        if key not in sets:
            sets[key] = {
                "share_token": q.share_token,
                "questions": [],
            }

        sets[key]["questions"].append({
            "id": q.id,
            "text": q.text,
        })

    return {"sets": list(sets.values())}


@router.get("/my/{token}/answers")
async def get_my_answers(
    token: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Question).where(
            Question.share_token == token,
            Question.owner_id == user.id,
        )
    )
    questions = result.scalars().all()

    if not questions:
        raise HTTPException(404, "Savollar to‘plami topilmadi.")

    output = []

    for question in questions:
        answers_result = await db.execute(
            select(Answer)
            .where(Answer.question_id == question.id)
            .order_by(Answer.created_at.desc())
        )
        answers = answers_result.scalars().all()

        output.append({
            "question_id": question.id,
            "question": question.text,
            "answers": [
                {
                    "name": answer.responder_name,
                    "text": answer.answer_text,
                    "created_at": answer.created_at,
                }
                for answer in answers
            ],
        })

    return {"questions": output}
