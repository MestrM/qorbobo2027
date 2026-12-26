from datetime import datetime
from pydantic import BaseModel, Field


class GiftCreate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    message: str = Field(max_length=5000)
    box_color: str = "red"
    ribbon_color: str = "gold"
    sticker: str | None = None


class GiftResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: int
    title: str
    created_at: datetime
    is_opened: bool = False
