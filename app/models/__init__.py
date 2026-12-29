
from sqlalchemy import select, text

from app.database.base import Base
from app.database.connection import engine, AsyncSessionLocal

# Barcha modellarni import qilish — create_all ularni ko'rishi uchun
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

from app.models.letter import Letter


async def init_db():
    # 1. Jadvallarni yaratish
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # USERS jadvali
        await conn.execute(text("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS user_code VARCHAR(8)
        """))

        # GIFTS jadvali
        await conn.execute(text("""
            ALTER TABLE gifts
            ADD COLUMN IF NOT EXISTS sender_name VARCHAR(100)
            NOT NULL DEFAULT 'Noma''lum'
        """))

        await conn.execute(text("""
            ALTER TABLE gifts
            ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(100)
        """))

        # Eski gift ustunlarini nullable qilish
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

        # QUESTIONS jadvali
        await conn.execute(text("""
            ALTER TABLE questions
            ADD COLUMN IF NOT EXISTS share_token VARCHAR(64)
        """))

        await conn.execute(text("""
            CREATE INDEX IF NOT EXISTS ix_questions_share_token
            ON questions (share_token)
        """))

        # ANSWERS jadvali
        await conn.execute(text("""
            ALTER TABLE answers
            ADD COLUMN IF NOT EXISTS responder_name VARCHAR(100)
            NOT NULL DEFAULT 'Anonim'
        """))

    # 2. Eski foydalanuvchilarga user_code berish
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

    # 3. user_code uchun UNIQUE index va NOT NULL
    async with engine.begin() as conn:
        await conn.execute(text("""
            CREATE UNIQUE INDEX IF NOT EXISTS ix_users_user_code
            ON users (user_code)
        """))

        await conn.execute(text("""
            ALTER TABLE users
            ALTER COLUMN user_code SET NOT NULL
        """)) 
        


