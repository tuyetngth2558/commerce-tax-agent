from __future__ import annotations

import hashlib
import hmac
import os
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import PyMongoError

from ..db import get_database

router = APIRouter()


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=32)


class RegisterResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str | None = None
    role: str
    status: str


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=1, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class AuthUserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str | None = None
    role: str
    status: str


def _hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return f"pbkdf2_sha256$120000${salt.hex()}${digest.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = stored_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except Exception:
        return False


def _user_response(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "full_name": user["full_name"],
        "phone": user.get("phone"),
        "role": user.get("role", "user"),
        "status": user.get("status", "active"),
    }


@router.post("/auth/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest):
    try:
        db = get_database()
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cấu hình cơ sở dữ liệu thiếu. Kiểm tra MONGO_URI / MONGO_DB_NAME.",
        ) from exc
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Không kết nối được cơ sở dữ liệu. Thử lại sau.",
        ) from exc

    email = payload.email.strip().lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=409, detail="Email đã được đăng ký.")

    now = datetime.now(timezone.utc)
    doc = {
        "email": email,
        "password_hash": _hash_password(payload.password),
        "full_name": payload.full_name.strip(),
        "phone": payload.phone.strip() if payload.phone else None,
        "role": "user",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    try:
        result = await db.users.insert_one(doc)
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Không ghi được cơ sở dữ liệu. Thử lại sau.",
        ) from exc
    doc["_id"] = result.inserted_id
    return _user_response(doc)


@router.post("/auth/login", response_model=AuthUserResponse)
async def login(payload: LoginRequest):
    try:
        db = get_database()
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cấu hình cơ sở dữ liệu thiếu. Kiểm tra MONGO_URI / MONGO_DB_NAME.",
        ) from exc
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Không kết nối được cơ sở dữ liệu. Thử lại sau.",
        ) from exc

    identifier = payload.identifier.strip()
    identifier_lower = identifier.lower()
    try:
        user = await db.users.find_one(
            {
                "$or": [
                    {"email": identifier_lower},
                    {"phone": identifier},
                ]
            }
        )
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Không đọc được cơ sở dữ liệu. Thử lại sau.",
        ) from exc
    if not user or not _verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Thông tin đăng nhập không đúng.")
    now = datetime.now(timezone.utc)
    if user.get("status") == "locked":
        raise HTTPException(status_code=403, detail="Tài khoản đã bị khóa.")
    if user.get("status") not in ("active", "inactive"):
        raise HTTPException(status_code=403, detail="Tài khoản không hoạt động.")
    update = {"updated_at": now}
    if user.get("status") == "inactive":
        update["status"] = "active"
    await db.users.update_one({"_id": user["_id"]}, {"$set": update})
    user.update(update)
    user["updated_at"] = now
    return _user_response(user)
