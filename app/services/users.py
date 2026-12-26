from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


async def get_user_by_telegram_id(
    db: AsyncSession,
    telegram_id: int,
) -> User | None:
    result = await db.execute(
        select(User).where(User.telegram_id == telegram_id)
    )
    return result.scalar_one_or_none()


async def create_user(
    db: AsyncSession,
    telegram_id: int,
    first_name: str,
    username: str | None = None,
) -> User:
    existing_user = await get_user_by_telegram_id(
        db,
        telegram_id,
    )

    if existing_user:
        return existing_user

    user = User(
        telegram_id=telegram_id,
        first_name=first_name,
        username=username,
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    return user
