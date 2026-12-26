from datetime import datetime
from pydantic import BaseModel, Field


class SackGiftCreate(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    decoration: str | None = None
    sender_name: str | None = None


class SackGiftResponse(BaseModel):
    id: int
    sender_id: int
    created_at: datetime
    is_opened: bool = False
