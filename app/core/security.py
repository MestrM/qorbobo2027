import hashlib
import secrets


def generate_secure_token(length: int = 32) -> str:
    """Tasodifiy xavfsiz token yaratadi."""
    return secrets.token_urlsafe(length)


def hash_value(value: str) -> str:
    """Qiymatning SHA-256 xeshini qaytaradi."""
    return hashlib.sha256(value.encode("utf-8")).hexdigest()
