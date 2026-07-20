from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"
UPLOAD_DIR = STATIC_DIR / "uploads"
DEMO_DIR = STATIC_DIR / "demo"
GENERATED_DIR = BASE_DIR / "generated"

for directory in (DATA_DIR, UPLOAD_DIR, DEMO_DIR, GENERATED_DIR):
    directory.mkdir(parents=True, exist_ok=True)

DATABASE_PATH = DATA_DIR / "urbantwin.db"
AI_PROVIDER = os.getenv("AI_PROVIDER", "mock").strip().lower()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "50"))
ALLOWED_ORIGINS = [
    value.strip()
    for value in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if value.strip()
]


def live_ai_enabled() -> bool:
    return AI_PROVIDER == "openai" and bool(OPENAI_API_KEY)

