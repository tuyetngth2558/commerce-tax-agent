from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..db import get_database, serialize_mongo

router = APIRouter()


class ComplianceSummaryResponse(BaseModel):
    has_data: bool
    score: int | None
    label: str | None
    metrics: list[dict[str, Any]]
    latest_estimation: dict[str, Any] | None
    alerts_count: int


class YearEndSummaryResponse(BaseModel):
    has_data: bool
    year: int | None
    total_revenue: float
    deducted_tax_amount: float
    payable_tax: float
    completed_reports: int
    total_reports: int
    readiness_score: int
    checklist: list[dict[str, Any]]
    latest_document: dict[str, Any] | None


def _score_label(score: int | None) -> str | None:
    if score is None:
        return None
    if score >= 80:
        return "Xuất sắc"
    if score >= 55:
        return "Ổn định"
    return "Cần chú ý"


async def _latest_year() -> int | None:
    db = get_database()
    for collection, field in (
        ("tax_estimations", "year"),
        ("revenue_reports", "year"),
        ("tax_deduction_documents", "tax_year"),
    ):
        doc = await db[collection].find_one({field: {"$ne": None}}, sort=[(field, -1)])
        if doc and doc.get(field):
            return int(doc[field])
    return None


@router.get("/compliance/summary", response_model=ComplianceSummaryResponse)
async def compliance_summary():
    db = get_database()
    try:
        latest = await db.tax_estimations.find_one({}, sort=[("created_at", -1)])
        if not latest:
            return {
                "has_data": False,
                "score": None,
                "label": None,
                "metrics": [],
                "latest_estimation": None,
                "alerts_count": 0,
            }

        total_revenue = float(latest.get("total_revenue") or 0)
        payable_tax = float(latest.get("payable_tax") or 0)
        difference = abs(float(latest.get("difference_amount") or 0))
        deducted = float(latest.get("deducted_tax_amount") or 0)
        alerts_count = await db.audit_logs.count_documents(
            {"entity_type": {"$in": ["tax_estimations", "revenue_reports", "tax_deduction_documents"]}}
        )

        threshold_pct = min(100, round((total_revenue / 500_000_000) * 100)) if total_revenue else 0
        difference_pct = min(100, round((difference / max(payable_tax, 1)) * 100)) if payable_tax else 0
        deduction_pct = min(100, round((deducted / max(payable_tax + deducted, 1)) * 100))
        stability = max(0, min(100, 100 - difference_pct - min(alerts_count * 4, 40)))
        score = round((stability * 0.45) + ((100 - difference_pct) * 0.25) + (deduction_pct * 0.15) + ((100 - min(threshold_pct, 100)) * 0.15))

        return {
            "has_data": True,
            "score": score,
            "label": _score_label(score),
            "metrics": [
                {"label": "Theo dõi ngưỡng 500 triệu", "value": threshold_pct},
                {"label": "Mức lệch số liệu", "value": difference_pct},
                {"label": "Tỷ lệ đã khấu trừ", "value": deduction_pct},
                {"label": "Ổn định tính thuế", "value": stability},
            ],
            "latest_estimation": serialize_mongo(latest),
            "alerts_count": alerts_count,
        }
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.get("/year-end/summary", response_model=YearEndSummaryResponse)
async def year_end_summary(year: int | None = Query(None, ge=2000, le=2100)):
    db = get_database()
    try:
        target_year = year or await _latest_year()
        if target_year is None:
            return {
                "has_data": False,
                "year": None,
                "total_revenue": 0,
                "deducted_tax_amount": 0,
                "payable_tax": 0,
                "completed_reports": 0,
                "total_reports": 0,
                "readiness_score": 0,
                "checklist": [],
                "latest_document": None,
            }

        revenue_docs = await db.revenue_reports.find({"year": target_year}).to_list(length=500)
        tax_docs = await db.tax_estimations.find({"year": target_year}).to_list(length=200)
        deduction_docs = await db.tax_deduction_documents.find({"tax_year": target_year}).to_list(length=200)
        latest_doc = await db.tax_deduction_documents.find_one({"tax_year": target_year}, sort=[("created_at", -1)])

        total_revenue = sum(float(doc.get("net_revenue") or doc.get("taxable_revenue") or doc.get("revenue_raw") or 0) for doc in revenue_docs)
        deducted_tax = sum(float(doc.get("deducted_tax_amount") or 0) for doc in deduction_docs)
        payable_tax = sum(float(doc.get("payable_tax") or 0) for doc in tax_docs)
        months = {int(doc["month"]) for doc in revenue_docs if doc.get("month")}
        has_estimation = bool(tax_docs)
        has_deductions = bool(deduction_docs)
        completed = len(months) + int(has_estimation) + int(has_deductions)
        total = 14
        readiness = round((completed / total) * 100) if total else 0

        checklist = [
            {
                "title": f"Đã đối soát {len(months)}/12 kỳ",
                "sub": "Dựa trên collection revenue_reports",
                "meta": f"Năm {target_year}",
                "done": len(months) >= 12,
            },
            {
                "title": "Đã có ước tính thuế",
                "sub": "Dựa trên collection tax_estimations",
                "meta": f"{len(tax_docs)} bản ghi",
                "done": has_estimation,
            },
            {
                "title": "Đã có chứng từ khấu trừ",
                "sub": "Dựa trên collection tax_deduction_documents",
                "meta": f"{len(deduction_docs)} chứng từ",
                "done": has_deductions,
            },
        ]

        return {
            "has_data": bool(revenue_docs or tax_docs or deduction_docs),
            "year": target_year,
            "total_revenue": total_revenue,
            "deducted_tax_amount": deducted_tax,
            "payable_tax": payable_tax,
            "completed_reports": completed,
            "total_reports": total,
            "readiness_score": readiness,
            "checklist": checklist,
            "latest_document": serialize_mongo(latest_doc) if latest_doc else None,
        }
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc
