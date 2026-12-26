"""
QORBOBO 2027
Asosiy ilovani ishga tushirish moduli.
"""

from fastapi import FastAPI

app = FastAPI(
    title="QORBOBO 2027",
    description=(
        "Anonim tilaklar, maxfiy sovg'alar "
        "va yarim tunda ochiladigan sirlar."
    ),
    version="1.0.0",
)


@app.get("/")
async def home():
    return {
        "project": "QORBOBO 2027",
        "status": "working",
        "message": "Ho-ho-ho! Qorbobo olamiga xush kelibsiz!",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
