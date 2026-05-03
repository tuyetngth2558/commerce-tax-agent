from __future__ import annotations

from datetime import datetime
from typing import Any

from bson import ObjectId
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
    total_revenue: float = 0
    payable_tax: float = 0
    deducted_tax_amount: float = 0
    difference_amount: float = 0
    trend: list[dict[str, Any]] = []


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


async def _store_ids_for_user(user_id: str | None) -> list[ObjectId] | None:
    if not user_id:
        return None
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="user_id khong hop le.")
    db = get_database()
    docs = await db.stores.find({"user_id": ObjectId(user_id)}, {"_id": 1}).to_list(length=500)
    return [doc["_id"] for doc in docs]


def _with_store_filter(query: dict[str, Any], store_ids: list[ObjectId] | None) -> dict[str, Any]:
    if store_ids is None:
        return query
    return {**query, "store_id": {"$in": store_ids}}


async def _latest_year(store_ids: list[ObjectId] | None = None) -> int | None:
    db = get_database()
    for collection, field in (
        ("tax_estimations", "year"),
        ("revenue_reports", "year"),
        ("tax_deduction_documents", "tax_year"),
    ):
        doc = await db[collection].find_one(
            _with_store_filter({field: {"$ne": None}}, store_ids),
            sort=[(field, -1)],
        )
        if doc and doc.get(field):
            return int(doc[field])
    return None


@router.get("/compliance/summary", response_model=ComplianceSummaryResponse)
async def compliance_summary(user_id: str | None = Query(None)):
    db = get_database()
    try:
        if not user_id:
            return {
                "has_data": False,
                "score": None,
                "label": None,
                "metrics": [],
                "latest_estimation": None,
                "alerts_count": 0,
                "total_revenue": 0,
                "payable_tax": 0,
                "deducted_tax_amount": 0,
                "difference_amount": 0,
                "trend": [],
            }
        store_ids = await _store_ids_for_user(user_id)
        query = _with_store_filter({}, store_ids)
        latest = await db.tax_estimations.find_one(query, sort=[("created_at", -1)])
        latest_by_store = await db.tax_estimations.aggregate(
            [
                {"$match": query},
                {"$sort": {"created_at": -1}},
                {"$group": {"_id": "$store_id", "doc": {"$first": "$$ROOT"}}},
            ]
        ).to_list(length=500)

        if not latest or not latest_by_store:
            return {
                "has_data": False,
                "score": None,
                "label": None,
                "metrics": [],
                "latest_estimation": None,
                "alerts_count": 0,
                "total_revenue": 0,
                "payable_tax": 0,
                "deducted_tax_amount": 0,
                "difference_amount": 0,
                "trend": [],
            }

        docs = [item["doc"] for item in latest_by_store if isinstance(item.get("doc"), dict)]
        total_revenue = sum(float(doc.get("total_revenue") or 0) for doc in docs)
        payable_tax = sum(float(doc.get("payable_tax") or 0) for doc in docs)
        difference = sum(abs(float(doc.get("difference_amount") or 0)) for doc in docs)
        deducted = sum(float(doc.get("deducted_tax_amount") or 0) for doc in docs)
        alerts_count = 0
        for doc in docs:
            detail = doc.get("calculation_detail") if isinstance(doc.get("calculation_detail"), dict) else {}
            alerts = detail.get("alerts") if isinstance(detail.get("alerts"), list) else []
            alerts_count += len(alerts)

        threshold_pct = min(100, round((total_revenue / 500_000_000) * 100)) if total_revenue else 0
        difference_pct = min(100, round((difference / max(payable_tax, 1)) * 100)) if payable_tax else 0
        deduction_pct = min(100, round((deducted / max(payable_tax + deducted, 1)) * 100))
        stability = max(0, min(100, 100 - difference_pct - min(alerts_count * 4, 40)))
        score = round((stability * 0.45) + ((100 - difference_pct) * 0.25) + (deduction_pct * 0.15) + ((100 - min(threshold_pct, 100)) * 0.15))
        trend_docs = await db.tax_estimations.find(query).sort("created_at", -1).to_list(length=1000)
        latest_by_period_store: dict[tuple[Any, int, int], dict[str, Any]] = {}
        for doc in trend_docs:
            year = doc.get("year")
            month = doc.get("month")
            if not year or not month:
                continue
            key = (doc.get("store_id"), int(year), int(month))
            if key not in latest_by_period_store:
                latest_by_period_store[key] = doc

        trend_by_period: dict[tuple[int, int], dict[str, Any]] = {}
        for (_, year, month), doc in latest_by_period_store.items():
            period_key = (year, month)
            item = trend_by_period.setdefault(
                period_key,
                {
                    "year": year,
                    "month": month,
                    "period": f"{month:02d}/{year}",
                    "total_revenue": 0.0,
                    "payable_tax": 0.0,
                    "alerts_count": 0,
                },
            )
            item["total_revenue"] += float(doc.get("total_revenue") or 0)
            item["payable_tax"] += float(doc.get("payable_tax") or 0)
            detail = doc.get("calculation_detail") if isinstance(doc.get("calculation_detail"), dict) else {}
            alerts = detail.get("alerts") if isinstance(detail.get("alerts"), list) else []
            item["alerts_count"] += len(alerts)

        trend = [
            trend_by_period[key]
            for key in sorted(trend_by_period.keys())[-12:]
        ]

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
            "total_revenue": total_revenue,
            "payable_tax": payable_tax,
            "deducted_tax_amount": deducted,
            "difference_amount": difference,
            "trend": trend,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc


@router.get("/year-end/summary", response_model=YearEndSummaryResponse)
async def year_end_summary(
    year: int | None = Query(None, ge=2000, le=2100),
    user_id: str | None = Query(None),
):
    db = get_database()
    try:
        if not user_id:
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
        store_ids = await _store_ids_for_user(user_id)
        target_year = year or await _latest_year(store_ids)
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

        revenue_docs = await db.revenue_reports.find(
            _with_store_filter({"year": target_year}, store_ids)
        ).to_list(length=500)
        tax_docs = await db.tax_estimations.find(
            _with_store_filter({"year": target_year}, store_ids)
        ).to_list(length=200)
        deduction_docs = await db.tax_deduction_documents.find(
            _with_store_filter({"tax_year": target_year}, store_ids)
        ).to_list(length=200)
        latest_doc = await db.tax_deduction_documents.find_one(
            _with_store_filter({"tax_year": target_year}, store_ids),
            sort=[("created_at", -1)],
        )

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
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc
