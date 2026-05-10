"""
GET /api/documents — kho chứng cứ / hồ sơ tham khảo của user (đọc từ DB).

Nguồn:
  - revenue_reports (snapshot doanh thu đã import)
  - tax_deduction_documents (chứng cứ giao dịch đã phân tích)
  - audit_logs (phiên upload có job_id)

Giá trị `status` trả về giữ cố định (vd. \"Đã xác nhận\") để khớp bộ lọc UI.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..db import get_database, serialize_mongo

router = APIRouter()


class DocumentItem(BaseModel):
    id: str
    store_id: str
    store_name: str | None = None
    period: str | None = None
    document_type: str  # 'dữ liệu bán hàng' | 'chứng cứ giao dịch' | 'hóa đơn / biên nhận' | 'sao kê / screenshot' | 'hoàn trả / hủy đơn' | 'khác'
    source_channel: str  # 'upload thủ công' | 'OCR/VLM' | 'import từ file'
    status: str  # 'Đã xác nhận' | 'Cần xem lại' | 'Thiếu thông tin' | 'Đã dùng cho hồ sơ' | 'Chưa phân loại'
    filename: str | None = None
    file_url: str | None = None
    file_kind: str | None = None  # 'csv' | 'pdf' | 'image'
    job_id: str | None = None
    user_id: str | None = None
    uploaded_at: str | None = None
    confirmed_at: str | None = None
    confidence: float | None = None
    tags: list[str] = []


class DocumentsListResponse(BaseModel):
    documents: list[DocumentItem]
    total: int


def _extract_store_name(store_id: ObjectId, stores_cache: dict[str, str]) -> str:
    sid = str(store_id)
    return stores_cache.get(sid) or sid


def _format_period(month: int | None, year: int | None) -> str | None:
    if month and year:
        return f"{month:02d}/{year}"
    if year:
        return str(year)
    return None


@router.get("/documents", response_model=DocumentsListResponse)
async def list_documents(
    user_id: str | None = Query(None, description="Filter by user"),
    store_id: str | None = Query(None, description="Filter by store"),
    period: str | None = Query(None, description="Filter by period (MM/YYYY or YYYY)"),
    document_type: str | None = Query(None, description="Filter by document type"),
    status: str | None = Query(None, description="Filter by status"),
    source_channel: str | None = Query(None, description="Filter by source channel"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    if not user_id:
        return {"documents": [], "total": 0}
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="user_id khong hop le.")

    db = get_database()
    user_oid = ObjectId(user_id)

    # ── Lấy danh sách stores ──────────────────────────────────────────────
    store_docs = await db.stores.find({"user_id": user_oid}).to_list(length=500)
    user_store_ids = [s["_id"] for s in store_docs]
    stores_cache: dict[str, str] = {
        str(s["_id"]): s.get("store_name") or s.get("store_code") or str(s["_id"])
        for s in store_docs
    }

    if not user_store_ids:
        return {"documents": [], "total": 0}

    store_filter = user_store_ids
    if store_id:
        if not ObjectId.is_valid(store_id):
            raise HTTPException(status_code=400, detail="store_id khong hop le.")
        store_filter = [ObjectId(store_id)]

    # ── Collect documents từ các collection ──────────────────────────────
    items: list[DocumentItem] = []

    # 1. Revenue reports (dữ liệu bán hàng)
    rev_query: dict[str, Any] = {"store_id": {"$in": store_filter}}
    try:
        rev_docs = await db.revenue_reports.find(rev_query).sort("created_at", -1).to_list(length=500)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database error: {exc}") from exc

    for doc in rev_docs:
        month = doc.get("month")
        year = doc.get("year")
        p = _format_period(month, year)
        sid = doc.get("store_id")
        uploaded = doc.get("created_at")
        item = DocumentItem(
            id=str(doc["_id"]),
            store_id=str(sid) if sid else "",
            store_name=stores_cache.get(str(sid)) if sid else None,
            period=p,
            document_type="dữ liệu bán hàng",
            source_channel="upload thủ công",
            status="Đã xác nhận",
            filename=f"doanhthu_{year}_{month:02d}.csv" if year and month else None,
            file_url=doc.get("source_csv_url"),
            file_kind="csv",
            job_id=None,
            user_id=user_id,
            uploaded_at=serialize_mongo(uploaded) if uploaded else None,
            confirmed_at=serialize_mongo(uploaded) if uploaded else None,
            confidence=None,
            tags=["dữ liệu bán hàng"],
        )
        items.append(item)

    # 2. Tax deduction documents (chứng từ giao dịch)
    ded_query: dict[str, Any] = {"store_id": {"$in": store_filter}}
    try:
        ded_docs = await db.tax_deduction_documents.find(ded_query).sort("created_at", -1).to_list(length=500)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database error: {exc}") from exc

    for doc in ded_docs:
        sid = doc.get("store_id")
        uploaded = doc.get("created_at")
        is_pdf = bool(doc.get("pdf_url") and str(doc.get("pdf_url")).lower().endswith(".pdf"))
        doc_number = doc.get("document_number")
        _file_src = doc.get("pdf_url") or doc.get("image_url") or ""
        filename = (
            doc_number
            if doc_number
            else (_file_src.split("/")[-1] if _file_src else None)
        )
        parsed = doc.get("parsed_json") if isinstance(doc.get("parsed_json"), dict) else {}
        uctx = parsed.get("user_upload_context") if isinstance(parsed.get("user_upload_context"), dict) else {}
        user_ev_cat = uctx.get("evidence_category")
        type_label = (
            str(user_ev_cat).strip()
            if isinstance(user_ev_cat, str) and str(user_ev_cat).strip()
            else ("hóa đơn / biên nhận" if is_pdf else "chứng cứ giao dịch")
        )
        issuer_name = doc.get("issuer_name")
        pm = uctx.get("period_month")
        py = uctx.get("period_year")
        period_str: str | None = None
        try:
            if isinstance(pm, int) and isinstance(py, int) and 1 <= pm <= 12:
                period_str = f"{pm:02d}/{py}"
        except (TypeError, ValueError):
            period_str = None
        if period_str is None and doc.get("tax_year"):
            period_str = str(doc.get("tax_year"))

        item = DocumentItem(
            id=str(doc["_id"]),
            store_id=str(sid) if sid else "",
            store_name=stores_cache.get(str(sid)) if sid else None,
            period=period_str,
            document_type=type_label,
            source_channel="OCR/VLM" if is_pdf else "upload thủ công",
            status="Đã xác nhận",
            filename=filename,
            file_url=doc.get("pdf_url") or doc.get("image_url"),
            file_kind="pdf" if is_pdf else "image",
            job_id=None,
            user_id=user_id,
            uploaded_at=serialize_mongo(uploaded) if uploaded else None,
            confirmed_at=serialize_mongo(uploaded) if uploaded else None,
            confidence=float(doc.get("confidence") or 0) if doc.get("confidence") else None,
            tags=["chứng từ giao dịch"],
        )
        if issuer_name:
            item.tags.append(str(issuer_name))
        items.append(item)

    # 3. Audit logs (các phiên upload có file)
    audit_query: dict[str, Any] = {
        "actor_id": user_oid,
        "new_value.job_id": {"$exists": True, "$ne": None},
    }
    try:
        audit_docs = await db.audit_logs.find(audit_query).sort("created_at", -1).limit(200).to_list(length=200)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database error: {exc}") from exc

    for log in audit_docs:
        nv = log.get("new_value") if isinstance(log.get("new_value"), dict) else {}
        job_id = str(nv.get("job_id") or "")
        log_store_id = nv.get("store_id") or ""
        csv_url = nv.get("csv_url")
        invoice_url = nv.get("invoice_url")
        uploaded = log.get("created_at")

        # Nếu đã có trong revenue_reports hoặc tax_deduction_documents → bỏ qua
        if csv_url and any(i.file_url == csv_url for i in items):
            continue
        if invoice_url and any(i.file_url == invoice_url for i in items):
            continue

        uctx = nv.get("upload_context") if isinstance(nv.get("upload_context"), dict) else {}
        pm_l = uctx.get("period_month")
        py_l = uctx.get("period_year")
        audit_period: str | None = None
        try:
            if isinstance(pm_l, int) and isinstance(py_l, int) and 1 <= pm_l <= 12:
                audit_period = f"{pm_l:02d}/{py_l}"
        except (TypeError, ValueError):
            audit_period = None

        # Xác định loại
        if csv_url:
            type_label = "dữ liệu bán hàng"
            kind = "csv"
            url = csv_url
        elif invoice_url:
            is_pdf = str(invoice_url).lower().endswith(".pdf")
            type_label = "hóa đơn / biên nhận" if is_pdf else "chứng cứ giao dịch"
            evcat = uctx.get("evidence_category")
            if isinstance(evcat, str) and evcat.strip():
                type_label = evcat.strip()
            kind = "pdf" if is_pdf else "image"
            url = invoice_url
        else:
            continue

        items.append(DocumentItem(
            id=f"audit_{log['_id']}",
            store_id=log_store_id,
            store_name=stores_cache.get(log_store_id) if log_store_id else None,
            period=audit_period,
            document_type=type_label,
            source_channel="upload thủ công",
            status="Đã xác nhận",
            filename=nv.get("csv_filename") or nv.get("invoice_filename"),
            file_url=url,
            file_kind=kind,
            job_id=job_id,
            user_id=user_id,
            uploaded_at=serialize_mongo(uploaded) if uploaded else None,
            confirmed_at=serialize_mongo(uploaded) if uploaded else None,
        ))

    # ── Apply filters ──────────────────────────────────────────────────
    if period:
        items = [i for i in items if i.period and period in i.period]
    if document_type:
        items = [i for i in items if i.document_type == document_type]
    if status:
        items = [i for i in items if i.status == status]
    if source_channel:
        items = [i for i in items if i.source_channel == source_channel]

    # Sort by uploaded_at desc (newest first), with None at end
    def sort_key(item: DocumentItem) -> str:
        return item.uploaded_at or ""

    items.sort(key=sort_key, reverse=True)

    total = len(items)
    paged = items[offset:offset + limit]

    return DocumentsListResponse(
        documents=paged,
        total=total,
    )
