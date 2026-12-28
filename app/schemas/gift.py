from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class GiftCreate(BaseModel):
    sender_name: str = Field(min_length=1, max_length=100)
    recipient_name: str | None = Field(default=None, max_length=100)
    title: str = Field(min_length=1, max_length=100)
    message: str = Field(min_length=1, max_length=5000)
    box_color: str = "red"
    ribbon_color: str = "gold"
    sticker: str | None = None


class GiftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_name: str
    recipient_name: str | None = None
    title: str
    created_at: datetime
    is_opened: bool = False
