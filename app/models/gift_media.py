from datetime import datetime, timezone

from sqlalchemy import (
    Integer,
    String,
    DateTime,
    ForeignKey,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class GiftMedia(Base):
    __tablename__ = "gift_media"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    gift_id: Mapped[int] = mapped_column(
        ForeignKey("gifts.id"),
        nullable=False,
    )

    media_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    file_id: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
