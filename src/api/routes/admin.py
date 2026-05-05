from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from pymongo import ReturnDocument

from ..db import get_database, serialize_mongo

router = APIRouter()


class RagDocumentPayload(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    document_type: str = Field(default="law", max_length=80)
    document_number: str | None = Field(default=None, max_length=120)
    issued_date: datetime | None = None
    effective_date: datetime | None = None
    expired_date: datetime | None = None
    file_url: str | None = Field(default=None, max_length=600)
    status: str = Field(default="active", pattern="^(active|expired|draft)$")


class FeedbackStatusPayload(BaseModel):
    status: str = Field(pattern="^(new|reviewed|resolved|archived)$")


def _object_id(value: str | None, field_name: str) -> ObjectId:
    if not value or not ObjectId.is_valid(value):
        raise HTTPException(status_code=400, detail=f"{field_name} khong hop le.")
    return ObjectId(value)


async def _require_admin(admin_user_id: str | None) -> dict[str, Any]:
    db = get_database()
    admin_id = _object_id(admin_user_id, "admin_user_id")
    user = await db.users.find_one({"_id": admin_id})
    if not user:
        raise HTTPException(status_code=401, detail="Khong tim thay tai khoan admin.")
    if user.get("status") != "active" or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Chi admin moi co quyen truy cap.")
    return user


def _rag_document_response(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "title": doc.get("title"),
        "document_type": doc.get("document_type"),
        "document_number": doc.get("document_number"),
        "issued_date": serialize_mongo(doc.get("issued_date")),
        "effective_date": serialize_mongo(doc.get("effective_date")),
        "expired_date": serialize_mongo(doc.get("expired_date")),
        "file_url": doc.get("file_url"),
        "created_by": str(doc["created_by"]) if isinstance(doc.get("created_by"), ObjectId) else None,
        "status": doc.get("status", "active"),
        "created_at": serialize_mongo(doc.get("created_at")),
        "updated_at": serialize_mongo(doc.get("updated_at")),
    }


def _feedback_response(doc: dict[str, Any], user: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "user_id": str(doc["user_id"]) if isinstance(doc.get("user_id"), ObjectId) else None,
        "user_name": user.get("full_name") if user else None,
        "user_email": user.get("email") if user else None,
        "message_id": str(doc["message_id"]) if isinstance(doc.get("message_id"), ObjectId) else doc.get("message_id"),
        "rating": doc.get("rating"),
        "feedback_type": doc.get("feedback_type"),
        "comment": doc.get("comment"),
        "status": doc.get("status", "new"),
        "created_at": serialize_mongo(doc.get("created_at")),
        "updated_at": serialize_mongo(doc.get("updated_at")),
    }


@router.get("/admin/rag-documents")
async def list_rag_documents(
    admin_user_id: str = Query(...),
    limit: int = Query(100, ge=1, le=500),
):
    await _require_admin(admin_user_id)
    db = get_database()
    try:
        docs = await db.rag_documents.find({}).sort("created_at", -1).limit(limit).to_list(length=limit)
        return {"documents": [_rag_document_response(doc) for doc in docs]}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.post("/admin/rag-documents", status_code=201)
async def create_rag_document(payload: RagDocumentPayload, admin_user_id: str = Query(...)):
    admin = await _require_admin(admin_user_id)
    db = get_database()
    now = datetime.now(timezone.utc)
    doc = {
        "title": payload.title.strip(),
        "document_type": payload.document_type.strip() or "law",
        "document_number": payload.document_number.strip() if payload.document_number else None,
        "issued_date": payload.issued_date,
        "effective_date": payload.effective_date,
        "expired_date": payload.expired_date,
        "file_url": payload.file_url.strip() if payload.file_url else None,
        "created_by": admin["_id"],
        "status": payload.status,
        "created_at": now,
        "updated_at": now,
    }
    try:
        result = await db.rag_documents.insert_one(doc)
        doc["_id"] = result.inserted_id
        return {"document": _rag_document_response(doc)}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.put("/admin/rag-documents/{document_id}")
async def update_rag_document(
    document_id: str,
    payload: RagDocumentPayload,
    admin_user_id: str = Query(...),
):
    await _require_admin(admin_user_id)
    db = get_database()
    oid = _object_id(document_id, "document_id")
    update = {
        "title": payload.title.strip(),
        "document_type": payload.document_type.strip() or "law",
        "document_number": payload.document_number.strip() if payload.document_number else None,
        "issued_date": payload.issued_date,
        "effective_date": payload.effective_date,
        "expired_date": payload.expired_date,
        "file_url": payload.file_url.strip() if payload.file_url else None,
        "status": payload.status,
        "updated_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.rag_documents.find_one_and_update(
            {"_id": oid},
            {"$set": update},
            return_document=ReturnDocument.AFTER,
        )
        if not result:
            raise HTTPException(status_code=404, detail="Khong tim thay tai lieu RAG.")
        return {"document": _rag_document_response(result)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.delete("/admin/rag-documents/{document_id}", status_code=204)
async def delete_rag_document(document_id: str, admin_user_id: str = Query(...)):
    await _require_admin(admin_user_id)
    db = get_database()
    oid = _object_id(document_id, "document_id")
    try:
        result = await db.rag_documents.delete_one({"_id": oid})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Khong tim thay tai lieu RAG.")
        return None
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.get("/admin/user-feedback")
async def list_user_feedback(
    admin_user_id: str = Query(...),
    status: str | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
):
    await _require_admin(admin_user_id)
    db = get_database()
    query: dict[str, Any] = {}
    if status and status != "all":
        query["status"] = status
    try:
        docs = await db.user_feedback.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)
        user_ids = [doc["user_id"] for doc in docs if isinstance(doc.get("user_id"), ObjectId)]
        users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=len(user_ids)) if user_ids else []
        users_by_id = {user["_id"]: user for user in users}
        return {
            "feedback": [
                _feedback_response(doc, users_by_id.get(doc.get("user_id")))
                for doc in docs
            ]
        }
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.patch("/admin/user-feedback/{feedback_id}")
async def update_user_feedback_status(
    feedback_id: str,
    payload: FeedbackStatusPayload,
    admin_user_id: str = Query(...),
):
    await _require_admin(admin_user_id)
    db = get_database()
    oid = _object_id(feedback_id, "feedback_id")
    try:
        result = await db.user_feedback.find_one_and_update(
            {"_id": oid},
            {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc)}},
            return_document=ReturnDocument.AFTER,
        )
        if not result:
            raise HTTPException(status_code=404, detail="Khong tim thay feedback.")
        user = None
        if isinstance(result.get("user_id"), ObjectId):
            user = await db.users.find_one({"_id": result["user_id"]})
        return {"feedback": _feedback_response(result, user)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.get("/admin/user-stats")
async def user_stats(admin_user_id: str = Query(...)):
    await _require_admin(admin_user_id)
    db = get_database()
    try:
        role_counts = await db.users.aggregate(
            [{"$group": {"_id": "$role", "count": {"$sum": 1}}}]
        ).to_list(length=20)
        status_counts = await db.users.aggregate(
            [{"$group": {"_id": "$status", "count": {"$sum": 1}}}]
        ).to_list(length=20)
        recent_users = await db.users.find(
            {},
            {"password_hash": 0},
        ).sort("created_at", -1).limit(10).to_list(length=10)
        totals = {
            "total_users": await db.users.count_documents({}),
            "active_users": await db.users.count_documents({"status": "active"}),
            "admin_users": await db.users.count_documents({"role": "admin"}),
            "stores": await db.stores.count_documents({}),
            "rag_documents": await db.rag_documents.count_documents({}),
            "feedback": await db.user_feedback.count_documents({}),
        }
        return {
            "totals": totals,
            "role_counts": {str(item.get("_id") or "unknown"): int(item["count"]) for item in role_counts},
            "status_counts": {str(item.get("_id") or "unknown"): int(item["count"]) for item in status_counts},
            "recent_users": [serialize_mongo(user) for user in recent_users],
        }
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc
