from __future__ import annotations

import os
from functools import lru_cache
from datetime import date, datetime
from pathlib import Path
from typing import Any

from bson import ObjectId
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

# Luôn đọc `.env` ở thư mục gốc repo, kể cả khi chạy uvicorn từ thư mục khác (ví dụ `ui/`).
# Trước đây `load_dotenv()` chỉ tìm theo CWD nên dễ thiếu MONGO_URI → 500 ở /api/auth/*.
_PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(_PROJECT_ROOT / ".env")
load_dotenv()


def _mongo_uri() -> str:
    uri = os.getenv("MONGO_URI", "").strip()
    if not uri:
        raise RuntimeError("Missing MONGO_URI in environment")
    return uri


def _mongo_db_name() -> str:
    name = os.getenv("MONGO_DB_NAME", "").strip()
    if not name:
        raise RuntimeError("Missing MONGO_DB_NAME in environment")
    return name


@lru_cache(maxsize=1)
def get_mongo_client() -> AsyncIOMotorClient[Any]:
    return AsyncIOMotorClient(_mongo_uri(), serverSelectionTimeoutMS=5000)


def get_database() -> AsyncIOMotorDatabase[Any]:
    return get_mongo_client()[_mongo_db_name()]


async def ping_database() -> dict[str, str]:
    db = get_database()
    await db.command("ping")
    return {"status": "ok", "database": db.name}


def close_mongo_client() -> None:
    if get_mongo_client.cache_info().currsize:
        get_mongo_client().close()
        get_mongo_client.cache_clear()


def serialize_mongo(value: Any) -> Any:
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, list):
        return [serialize_mongo(item) for item in value]
    if isinstance(value, dict):
        return {key: serialize_mongo(item) for key, item in value.items()}
    return value
