"""QORBOBO 2027 — ma'lumotlar bazasini boshqarish."""

from sqlalchemy import select, text

from app.database.base import Base
from app.database.connection import engine, AsyncSessionLocal

# Barcha modellar
from app.models.user import User, generate_user_code
from app.models.wish import Wish
from app.models.question import Question, Answer
from app.models.custom_question import CustomQuestion
from app.models.gift import Gift
from app.models.gift_design import GiftDesign
from app.models.gift_media import GiftMedia
from app.models.letter import GiftLetter
from app.models.notification import Notification
from app.models.question_category import QuestionCategory
from app.models.sack import SackGift


async def init_db():
    """Barcha jadvallarni yaratish va bazani yangilash."""

    # 1. Jadvallarni yaratish
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # 2. Users jadvalini yangilash
        await conn.execute(text("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS user_code VARCHAR(8)
        """))

        # 3. Gifts jadvalini yangilash
        await conn.execute(text("""
            ALTER TABLE gifts
            ADD COLUMN IF NOT EXISTS sender_name
            VARCHAR(100) NOT NULL DEFAULT 'Noma''lum'
        """))

        await conn.execute(text("""
            ALTER TABLE gifts
            ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(100)
        """))

        # 4. Eski ID ustunlarini majburiy bo'lmagan qilish
        await conn.execute(text("""
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1
                    FROM information_schema.columns
                    WHERE table_name = 'gifts'
                    AND column_name = 'sender_id'
                ) THEN
                    ALTER TABLE gifts
                    ALTER COLUMN sender_id DROP NOT NULL;
                END IF;

                IF EXISTS (
                    SELECT 1
                    FROM information_schema.columns
                    WHERE table_name = 'gifts'
                    AND column_name = 'recipient_id'
                ) THEN
                    ALTER TABLE gifts
                    ALTER COLUMN recipient_id DROP NOT NULL;
                END IF;
            END $$;
        """))

    # 5. Eski foydalanuvchilarga maxsus kod berish
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(User).where(User.user_code.is_(None))
        )

        users = result.scalars().all()

        for user in users:
            while True:
                code = generate_user_code()

                exists = await db.execute(
                    select(User.id).where(
                        User.user_code == code
                    )
                )

                if exists.scalar_one_or_none() is None:
                    user.user_code = code
                    break

        await db.commit()

    # 6. Indeks va cheklovlar
    async with engine.begin() as conn:
        await conn.execute(text("""
            CREATE UNIQUE INDEX IF NOT EXISTS
            ix_users_user_code
            ON users (user_code)
        """))

        await conn.execute(text("""
            ALTER TABLE users
            ALTER COLUMN user_code SET NOT NULL
        """))
