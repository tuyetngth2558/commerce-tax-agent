"""
Endpoint 4 — GET /api/{job_id}/explain
Trả về giải thích chi tiết cho từng cảnh báo (actionable explanations).
"""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..session_store import get_session

router = APIRouter()


class ExplanationItem(BaseModel):
    code:               str
    level:              str
    message:            str
    conclusion:         str
    reason:             str
    data_used:          dict[str, Any]
    recommended_action: str


class ExplainResponse(BaseModel):
    job_id:              str
    status:              str
    has_explanations:    bool                    = False
    alert_explanations:  list[ExplanationItem]   = []
    note:                Optional[str]           = None


@router.get("/{job_id}/explain", response_model=ExplainResponse)
def get_explain(job_id: str):
    """
    **Giải thích chi tiết cho từng cảnh báo.**

    Mỗi mục trong `alert_explanations` gồm:
    - `code` / `level`: định danh cảnh báo.
    - `message`: nội dung cảnh báo gốc.
    - `conclusion`: câu kết luận ngắn.
    - `reason`: lý do hệ thống cảnh báo + dữ liệu đang được dùng.
    - `data_used`: các giá trị đã dùng để tính.
    - `recommended_action`: người dùng cần sửa ở đâu để hệ thống tính lại.

    Nếu doanh thu chưa vượt ngưỡng, trả về `has_explanations: false`.
    """
    session = get_session(job_id)
    if session is None:
        raise HTTPException(404, f"Không tìm thấy job_id: '{job_id}'")

    if session.status == "processing":
        return ExplainResponse(job_id=job_id, status="processing")

    if session.status == "error":
        raise HTTPException(500, f"Pipeline lỗi: {session.error}")

    result      = session.result or {}
    raw_items   = result.get("alert_explanations") or []

    if not raw_items:
        return ExplainResponse(
            job_id           = job_id,
            status           = "done",
            has_explanations = False,
            note             = (
                "Doanh thu chưa vượt ngưỡng 500 triệu hoặc không có cảnh báo cần giải thích."
            ),
        )

    items: list[ExplanationItem] = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        ex = item.get("explanation") if isinstance(item.get("explanation"), dict) else {}
        items.append(ExplanationItem(
            code               = item.get("code", "N/A"),
            level              = item.get("level", "N/A"),
            message            = item.get("message", ""),
            conclusion         = ex.get("conclusion", ""),
            reason             = ex.get("reason", ""),
            data_used          = ex.get("data_used") if isinstance(ex.get("data_used"), dict) else {},
            recommended_action = ex.get("recommended_action", ""),
        ))

    return ExplainResponse(
        job_id             = job_id,
        status             = "done",
        has_explanations   = True,
        alert_explanations = items,
    )
