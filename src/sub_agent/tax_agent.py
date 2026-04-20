"""
Tax Agent: Tax Calculator
Calculates Vietnamese taxes — VAT, corporate income tax (CIT), personal income tax (PIT).
"""

from __future__ import annotations

import logging
from typing import Optional

from ..agentState import AgentState

logger = logging.getLogger(__name__)

# ── Tax configuration (Vietnam rates) ────────────────────────────────────────

_VAT_RATES: dict[str, float] = {
    "standard": 0.10,   # most goods & services
    "reduced":  0.05,   # essential goods
    "zero":     0.00,   # exports
}

_CIT_RATES: dict[str, float] = {
    "standard":    0.20,   # general rate
    "sme":         0.17,   # small & medium enterprises
    "preferential": 0.10,  # hi-tech zones, etc.
}

# Progressive PIT brackets (VND / year, cumulative lower bound)
_PIT_BRACKETS: list[dict] = [
    {"limit": 60_000_000,   "rate": 0.05},
    {"limit": 120_000_000,  "rate": 0.10},
    {"limit": 216_000_000,  "rate": 0.15},
    {"limit": 384_000_000,  "rate": 0.20},
    {"limit": 624_000_000,  "rate": 0.25},
    {"limit": 960_000_000,  "rate": 0.30},
    {"limit": float("inf"), "rate": 0.35},
]

# ── Individual calculation helpers ───────────────────────────────────────────


def _calc_vat(subtotal: float, rate_type: str = "standard") -> dict:
    rate = _VAT_RATES.get(rate_type, _VAT_RATES["standard"])
    vat = subtotal * rate
    return {
        "tax_type": "VAT",
        "rate_type": rate_type,
        "rate": rate,
        "subtotal": subtotal,
        "tax_amount": round(vat, 2),
        "total_after_tax": round(subtotal + vat, 2),
    }


def _calc_cit(taxable_income: float, rate_type: str = "standard") -> dict:
    rate = _CIT_RATES.get(rate_type, _CIT_RATES["standard"])
    tax = taxable_income * rate
    return {
        "tax_type": "Corporate Income Tax (CIT)",
        "rate_type": rate_type,
        "rate": rate,
        "taxable_income": taxable_income,
        "tax_amount": round(tax, 2),
        "net_income": round(taxable_income - tax, 2),
    }


def _calc_pit(annual_income: float, deductions: float = 0.0) -> dict:
    taxable = max(0.0, annual_income - deductions)
    tax = 0.0
    breakdown: list[dict] = []
    remaining = taxable
    prev = 0.0

    for bracket in _PIT_BRACKETS:
        if remaining <= 0:
            break
        width = bracket["limit"] - prev
        chunk = min(remaining, width)
        tax_chunk = chunk * bracket["rate"]
        breakdown.append({
            "bracket": f">{prev:,.0f} – {bracket['limit']:,.0f}",
            "rate": bracket["rate"],
            "taxable_amount": chunk,
            "tax": round(tax_chunk, 2),
        })
        tax += tax_chunk
        remaining -= chunk
        prev = bracket["limit"]

    return {
        "tax_type": "Personal Income Tax (PIT)",
        "annual_income": annual_income,
        "deductions": deductions,
        "taxable_income": taxable,
        "tax_amount": round(tax, 2),
        "net_income": round(annual_income - tax, 2),
        "effective_rate": round(tax / annual_income, 4) if annual_income > 0 else 0.0,
        "bracket_breakdown": breakdown,
    }


# ── Public entry point ────────────────────────────────────────────────────────


def run_tax_calculation(
    tax_type: str,
    amount: float,
    rate_type: Optional[str] = None,
    deductions: Optional[float] = None,
) -> dict:
    """
    Calculate tax and return a structured result.

    Args:
        tax_type:   ``"vat"`` | ``"cit"`` | ``"pit"``
        amount:     Base amount in VND.
        rate_type:  VAT → ``"standard"`` | ``"reduced"`` | ``"zero"``.
                    CIT → ``"standard"`` | ``"sme"`` | ``"preferential"``.
        deductions: PIT only — total annual deductions (VND).

    Returns:
        Dict containing tax type, rate, amounts, and breakdown.
    """
    logger.info("[TaxAgent] tax_type=%s amount=%s", tax_type, f"{amount:,.0f}")

    key = tax_type.lower().strip()

    if key == "vat":
        result = _calc_vat(amount, rate_type or "standard")
    elif key in ("cit", "corporate"):
        result = _calc_cit(amount, rate_type or "standard")
    elif key in ("pit", "personal"):
        result = _calc_pit(amount, deductions or 0.0)
    else:
        result = {
            "error": (
                f"Loại thuế không hợp lệ: '{tax_type}'. "
                "Hỗ trợ: 'vat', 'cit', 'pit'."
            )
        }

    logger.info("[TaxAgent] Result: %s", result)
    return result


class TaxAgent:
    """
    Tax sub-agent: Tính thuế VAT và CIT theo luật Việt Nam.

    Tuân theo MiAI pattern với interface `run(state) -> dict`.
    Đồng thời giữ các method node `calc_vat`/`calc_cit` cho tương thích luồng hiện tại.
    """

    def calc_vat(self, state) -> dict:
        """LangGraph node — tính VAT 10% trên tổng doanh thu."""
        revenue = (state.get("financial_summary") or {}).get("total_revenue", 0.0)
        revenue = _safe_float(revenue, 0.0)
        logger.info("[TaxAgent] Tính VAT trên doanh thu: %s VND", f"{revenue:,.0f}")
        result = run_tax_calculation(tax_type="vat", amount=revenue, rate_type="standard")
        logger.info("[TaxAgent] VAT phải nộp: %s VND", f"{result.get('tax_amount', 0):,.0f}")
        return {"vat_result": result}

    def calc_cit(self, state: AgentState) -> dict:
        """LangGraph node — tính CIT 20% trên thu nhập chịu thuế."""
        taxable = (state.get("financial_summary") or {}).get("taxable_income", 0.0)
        taxable = _safe_float(taxable, 0.0)
        logger.info("[TaxAgent] Tính CIT trên thu nhập chịu thuế: %s VND", f"{taxable:,.0f}")
        result = run_tax_calculation(tax_type="cit", amount=taxable, rate_type="standard")
        logger.info("[TaxAgent] CIT phải nộp: %s VND", f"{result.get('tax_amount', 0):,.0f}")
        return {"cit_result": result}

    def run(self, state: AgentState) -> dict:
        """
        Chuẩn sub-agent: nhận AgentState và trả về state patch.
        Tự tính VAT/CIT nếu có số liệu phù hợp trong financial_summary.
        """
        financial_summary = state.get("financial_summary") or {}
        if not financial_summary:
            return {"errors": ["TaxAgent: thiếu financial_summary trong state."]}

        patch: dict = {}
        revenue = _safe_float(financial_summary.get("total_revenue"), 0.0)
        taxable_income = _safe_float(financial_summary.get("taxable_income"), 0.0)

        if revenue > 0:
            patch.update(self.calc_vat(state))
        if taxable_income > 0:
            patch.update(self.calc_cit(state))

        if not patch:
            patch["errors"] = ["TaxAgent: không có dữ liệu doanh thu/thu nhập chịu thuế hợp lệ để tính thuế."]
        return patch


class TaxCalculatorMCP(TaxAgent):
    """Backward-compatible alias for previous class name."""


def _safe_float(value: object, default: float = 0.0) -> float:
    try:
        if value is None:
            return default
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return default


def get_schema() -> dict:
    """Return the tax agent schema (for registration with the main agent)."""
    return {
        "name": "tax_calculator",
        "description": (
            "Tính toán các loại thuế Việt Nam (VAT, thuế TNDN, thuế TNCN) "
            "dựa trên số liệu tài chính. Trả về chi tiết thuế phải nộp, "
            "thuế suất áp dụng và thu nhập/doanh thu sau thuế."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "tax_type": {
                    "type": "string",
                    "enum": ["vat", "cit", "pit"],
                    "description": "Loại thuế: 'vat' (VAT), 'cit' (thuế TNDN), 'pit' (thuế TNCN)",
                },
                "amount": {
                    "type": "number",
                    "description": "Số tiền cơ sở tính thuế (VND)",
                },
                "rate_type": {
                    "type": "string",
                    "description": (
                        "VAT: 'standard' | 'reduced' | 'zero'. "
                        "CIT: 'standard' | 'sme' | 'preferential'. "
                        "Bỏ qua với PIT."
                    ),
                },
                "deductions": {
                    "type": "number",
                    "description": "Chỉ dùng cho PIT — tổng khoản giảm trừ trong năm (VND)",
                },
            },
            "required": ["tax_type", "amount"],
        },
    }
