from datetime import datetime
from pydantic import BaseModel, Field


class QuestionCreate(BaseModel):
    text: str = Field(min_length=3, max_length=1000)


class QuestionResponse(BaseModel):
    id: int
    text: str
    created_at: datetime


class AnswerCreate(BaseModel):
    question_id: int
    answer_text: str = Field(min_length=1, max_length=3000)
    is_anonymous: bool = True
