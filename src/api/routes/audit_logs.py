from __future__ import annotations

from typing import Any

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..db import get_database, serialize_mongo

router = APIRouter()


class AuditLogsResponse(BaseModel):
    audit_logs: list[dict[str, Any]]


@router.get("/audit-logs", response_model=AuditLogsResponse)
async def list_audit_logs(
    limit: int = Query(50, ge=1, le=200),
    user_id: str | None = Query(None),
):
    db = get_database()
    query: dict[str, Any] = {}
    if not user_id:
        return {"audit_logs": []}
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="user_id khong hop le.")
    query["actor_id"] = ObjectId(user_id)
    try:
        docs = await db.audit_logs.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc

    logs: list[dict[str, Any]] = []
    for log in docs:
        actor = None
        actor_id = log.get("actor_id")
        if isinstance(actor_id, ObjectId):
            actor = await db.users.find_one({"_id": actor_id})

        logs.append(
            {
                "id": str(log["_id"]),
                "actor": serialize_mongo(actor) if actor else None,
                "actor_id": serialize_mongo(actor_id),
                "actor_name": actor.get("full_name") if actor else None,
                "actor_email": actor.get("email") if actor else None,
                "action": log.get("action"),
                "entity_type": log.get("entity_type"),
                "entity_id": serialize_mongo(log.get("entity_id")),
                "old_value": serialize_mongo(log.get("old_value")),
                "new_value": serialize_mongo(log.get("new_value")),
                "created_at": serialize_mongo(log.get("created_at")),
            }
        )

    return {"audit_logs": logs}
