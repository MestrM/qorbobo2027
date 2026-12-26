from datetime import datetime
from zoneinfo import ZoneInfo


TIMEZONE = ZoneInfo("Asia/Tashkent")

UNLOCK_TIME = datetime(
    2027, 1, 1, 0, 0, 0,
    tzinfo=TIMEZONE,
)


def are_gifts_unlocked() -> bool:
    """Sovg'alarni ochish vaqti kelganini tekshiradi."""
    current_time = datetime.now(TIMEZONE)
    return current_time >= UNLOCK_TIME


def get_unlock_time() -> datetime:
    """Sovg'alar ochiladigan vaqtni qaytaradi."""
    return UNLOCK_TIME
