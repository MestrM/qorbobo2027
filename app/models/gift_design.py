from datetime import datetime, timezone

from sqlalchemy import (
    Integer,
    String,
    DateTime,
    ForeignKey,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class GiftDesign(Base):
    __tablename__ = "gift_designs"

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

    box_shape: Mapped[str] = mapped_column(
        String(50),
        default="classic",
    )

    box_color: Mapped[str] = mapped_column(
        String(50),
        default="red",
    )

    lid_style: Mapped[str] = mapped_column(
        String(50),
        default="standard",
    )

    pattern: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    ribbon_color: Mapped[str] = mapped_column(
        String(50),
        default="gold",
    )

    decoration: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    label_text: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
