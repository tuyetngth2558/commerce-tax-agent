from __future__ import annotations

import hashlib
import hmac
import os
import re
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import PyMongoError

from ..db import get_database

router = APIRouter()

GMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@gmail\.com$")
PHONE_RE = re.compile(r"^\d{10}$")
PASSWORD_UPPER_RE = re.compile(r"[A-Z]")
PASSWORD_LOWER_RE = re.compile(r"[a-z]")
PASSWORD_DIGIT_RE = re.compile(r"\d")
PASSWORD_SPECIAL_RE = re.compile(r"[^A-Za-z0-9]")


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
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


def _normalize_phone(phone: str | None) -> str | None:
    if phone is None:
        return None
    return re.sub(r"\D", "", phone)


def _is_strong_password(password: str) -> bool:
    return all(
        pattern.search(password)
        for pattern in (
            PASSWORD_UPPER_RE,
            PASSWORD_LOWER_RE,
            PASSWORD_DIGIT_RE,
            PASSWORD_SPECIAL_RE,
        )
    )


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
    phone = _normalize_phone(payload.phone)
    if not GMAIL_RE.fullmatch(email):
        raise HTTPException(status_code=422, detail="Email phải là Gmail hợp lệ, ví dụ name@gmail.com.")
    if phone and not PHONE_RE.fullmatch(phone):
        raise HTTPException(status_code=422, detail="Số điện thoại phải gồm đúng 10 chữ số.")
    if not _is_strong_password(payload.password):
        raise HTTPException(
            status_code=422,
            detail="Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt.",
        )

    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=409, detail="Email đã được đăng ký.")
    if phone:
        existing_phone = await db.users.find_one({"phone": phone})
        if existing_phone:
            raise HTTPException(status_code=409, detail="Số điện thoại đã được đăng ký.")

    now = datetime.now(timezone.utc)
    doc = {
        "email": email,
        "password_hash": _hash_password(payload.password),
        "full_name": payload.full_name.strip(),
        "phone": phone,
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
    phone_identifier = _normalize_phone(identifier)
    if "@" in identifier:
        if not GMAIL_RE.fullmatch(identifier_lower):
            raise HTTPException(status_code=422, detail="Email đăng nhập phải là Gmail hợp lệ.")
    elif not phone_identifier or not PHONE_RE.fullmatch(phone_identifier):
        raise HTTPException(status_code=422, detail="Số điện thoại đăng nhập phải gồm đúng 10 chữ số.")
    try:
        user = await db.users.find_one(
            {
                "$or": [
                    {"email": identifier_lower},
                    {"phone": phone_identifier},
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
