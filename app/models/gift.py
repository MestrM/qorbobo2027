from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Gift(Base):
    __tablename__ = "gifts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Eski ustunlar — mavjud bazadagi ma'lumotlar uchun saqlanadi
    sender_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    recipient_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )

    # Yangi ism ustunlari
    sender_name: Mapped[str] = mapped_column(String(100), nullable=False)
    recipient_name: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    title: Mapped[str] = mapped_column(String(100), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    box_color: Mapped[str] = mapped_column(String(30), default="red")
    ribbon_color: Mapped[str] = mapped_column(String(30), default="gold")
    sticker: Mapped[str | None] = mapped_column(String(100), nullable=True)

    is_opened: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )
