from datetime import datetime, timezone

from sqlalchemy import (
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class GiftLetter(Base):
    __tablename__ = "gift_letters"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    gift_id: Mapped[int] = mapped_column(
        ForeignKey("gifts.id"),
        nullable=False,
        unique=True,
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    paper_style: Mapped[str] = mapped_column(
        String(50),
        default="festive",
    )

    background_color: Mapped[str] = mapped_column(
        String(50),
        default="cream",
    )

    font_style: Mapped[str] = mapped_column(
        String(50),
        default="classic",
    )

    text_color: Mapped[str] = mapped_column(
        String(50),
        default="dark",
    )

    wax_seal: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
