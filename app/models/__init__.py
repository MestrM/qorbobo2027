
"""QORBOBO 2027 ma'lumotlar bazasini yaratish va xavfsiz yangilash."""

from sqlalchemy import select, text

from app.database.base import Base
from app.database.connection import engine, AsyncSessionLocal

# Barcha modellarni import qilish metadata ro'yxatga olinishini ta'minlaydi.
from app.models.user import User, generate_user_code
from app.models.wish import Wish
from app.models.question import Question, Answer

# Agar ushbu modellar mavjud bo'lsa, ularni ham import qilish kerak:
# from app.models.sack import SackGift


async def init_db():
    """Jadvallarni yaratadi va eski foydalanuvchilarga kod beradi."""

    # 1. Barcha modellar jadvallarini yaratish.
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # 2. Eski users jadvaliga user_code ustunini qo'shish.
        await conn.execute(
            text(
                "ALTER TABLE users "
                "ADD COLUMN IF NOT EXISTS user_code VARCHAR(8)"
            )
        )

    # 3. Eski foydalanuvchilarga noyob kod berish.
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(User).where(User.user_code.is_(None))
        )
        users = result.scalars().all()

        for user in users:
            while True:
                code = generate_user_code()

                exists = await db.execute(
                    select(User.id).where(User.user_code == code)
                )

                if exists.scalar_one_or_none() is None:
                    user.user_code = code
                    break

        await db.commit()

    # 4. user_code uchun noyob indeks va NOT NULL cheklovi.
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS "
                "ix_users_user_code ON users (user_code)"
            )
        )

        await conn.execute(
            text(
                "ALTER TABLE users "
                "ALTER COLUMN user_code SET NOT NULL"
            )
        )
