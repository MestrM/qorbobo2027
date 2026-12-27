
"""QORBOBO 2027 ma'lumotlar bazasini xavfsiz yangilash."""

from sqlalchemy import select, text

from app.database.connection import engine, AsyncSessionLocal
from app.models.user import User
from app.models.foydalanuvchi import generate_user_code


async def init_db():
    # Avval yangi ustunni mavjud jadvalga qo'shamiz.
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "ALTER TABLE users "
                "ADD COLUMN IF NOT EXISTS user_code VARCHAR(8)"
            )
        )

    # Eski foydalanuvchilarga noyob kod beramiz.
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

    # Kod ustuniga noyoblik va majburiylik qo'yamiz.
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
