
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


class Letter(Base):
    __tablename__ = "letters"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    sender_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    sender_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="Anonim",
    )

    recipient_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    paper: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="winter",
    )

    font: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="elegant",
    )

    media_url: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    share_token: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        unique=True,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
