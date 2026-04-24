from __future__ import annotations

import csv
import io
import logging
import operator
from pathlib import Path
from typing import Optional

from typing_extensions import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

from ..agentState import AgentState

logger = logging.getLogger(__name__)

_CSV_OUTPUT_FIELDS = (
    "seller_id",
    "period",
    "industry",
    "platform_name",
    "revenue_raw",
    "platform_fees",
    "refunds",
)

_CSV_NUMERIC_FIELDS = {"revenue_raw", "platform_fees", "refunds"}


# ════════════════════════════════════════════════════════════════════════════
# 1. State nội bộ của sub-agent graph
# ════════════════════════════════════════════════════════════════════════════

class CSVAgentState(TypedDict):
    csv_path: str                              # đầu vào
    raw_csv:  Optional[str]                    # sau read_csv_node
    filename: Optional[str]                    # sau read_csv_node
    headers:  Optional[list[str]]              # sau parse_node
    rows:     Optional[list[dict]]             # sau parse_node
    summary:  Optional[dict]                   # sau summarize_node
    result:   Optional[dict]                   # output cuối
    errors:   Annotated[list[str], operator.add]


# ════════════════════════════════════════════════════════════════════════════
# 2. Nodes
# ════════════════════════════════════════════════════════════════════════════

def _read_csv_node(state: CSVAgentState) -> dict:
    """Node 1 — Đọc file CSV từ disk."""
    csv_path = state["csv_path"]
    path     = Path(csv_path)

    if not path.exists() or not path.is_file():
        return {"errors": [f"File không tồn tại: {csv_path}"]}

    try:
        raw = path.read_text(encoding="utf-8-sig")
    except Exception as exc:
        return {"errors": [f"Không đọc được file '{csv_path}': {exc}"]}

    if not raw or not raw.strip():
        return {"errors": [f"File rỗng: {csv_path}"]}

    logger.info("[CSVAgent] Đọc xong %s (%d bytes)", path.name, len(raw))
    return {"raw_csv": raw, "filename": path.name}


def _parse_node(state: CSVAgentState) -> dict:
    """Node 2 — Parse CSV thành headers + rows."""
    raw = state.get("raw_csv") or ""
    try:
        reader  = csv.DictReader(io.StringIO(raw.strip()))
        rows    = [dict(r) for r in reader]
        headers = list(reader.fieldnames or [])
    except Exception as exc:
        return {"errors": [f"Lỗi parse CSV: {exc}"]}

    if not rows:
        return {"errors": ["CSV không có dòng dữ liệu nào."]}

    logger.info("[CSVAgent] Parse xong — %d dòng, %d cột", len(rows), len(headers))
    return {"headers": headers, "rows": rows}


def _summarize_node(state: CSVAgentState) -> dict:
    """Node 3 — Chỉ tính summary cho 3 cột số chuẩn schema."""
    rows    = state.get("rows")    or []

    summary: dict[str, dict] = {}
    for col in _CSV_NUMERIC_FIELDS:
        values: list[float] = []
        for row in rows:
            try:
                values.append(float(str(row.get(col, "")).replace(",", "").strip()))
            except ValueError:
                pass
        if not values:
            continue
        total = sum(values)
        summary[col] = {
            "count": len(values),
            "sum":   _as_num(total),
            "min":   _as_num(min(values)),
            "max":   _as_num(max(values)),
            "avg":   _as_num(total / len(values)),
        }

    logger.info("[CSVAgent] Tổng hợp — %d cột số: %s", len(summary), list(summary.keys()))
    return {"summary": summary}


def _build_result_node(state: CSVAgentState) -> dict:
    """Node 4 — Đóng gói output cuối trả về cho aggregate_node."""
    rows    = state.get("rows")    or []
    normalized_rows = [_normalize_csv_row(r) for r in rows]
    result  = {
        "source":   "csv_extractor",
        "csv_path": state["csv_path"],
        "data": {
            "headers":   list(_CSV_OUTPUT_FIELDS),
            "row_count": len(rows),
            "summary":   state.get("summary") or {},
            "records":   normalized_rows,
        },
    }
    logger.info("[CSVAgent] Hoàn thành — %d dòng", len(rows))
    return {"result": result}


def _as_num(v: float) -> int | float:
    """Trả int nếu là số nguyên, float nếu có phần thập phân."""
    r = round(v, 2)
    return int(r) if r == int(r) else r


def _normalize_csv_row(row: dict) -> dict:
    """
    Chuẩn hóa mỗi dòng CSV theo field.md (CSV doanh thu).
    Field thiếu/blank sẽ trả về 'N/A'.
    """
    out: dict = {}
    for field in _CSV_OUTPUT_FIELDS:
        raw = row.get(field)
        if raw is None or str(raw).strip() == "":
            out[field] = "N/A"
            continue

        if field in _CSV_NUMERIC_FIELDS:
            parsed = _to_number(raw)
            out[field] = parsed if parsed is not None else "N/A"
        else:
            out[field] = str(raw).strip()
    return out


def _to_number(v) -> Optional[int | float]:
    try:
        n = float(str(v).replace(",", "").strip())
    except (TypeError, ValueError):
        return None
    return int(n) if n.is_integer() else round(n, 2)


# ════════════════════════════════════════════════════════════════════════════
# 3. Routing
# ════════════════════════════════════════════════════════════════════════════

def _route_after_read(state: CSVAgentState) -> str:
    if state.get("errors") or not state.get("raw_csv"):
        return "build_result"
    return "parse"


def _route_after_parse(state: CSVAgentState) -> str:
    if not state.get("headers") or not state.get("rows"):
        return "build_result"
    return "summarize"


# ════════════════════════════════════════════════════════════════════════════
# 4. Graph
# ════════════════════════════════════════════════════════════════════════════

def _build_csv_graph():
    """
    START → read_csv → parse → summarize → build_result → END
                ↓(err)   ↓(err)
            build_result  build_result
    """
    g = StateGraph(CSVAgentState)

    g.add_node("read_csv",     _read_csv_node)
    g.add_node("parse",        _parse_node)
    g.add_node("summarize",    _summarize_node)
    g.add_node("build_result", _build_result_node)

    g.add_edge(START, "read_csv")
    g.add_conditional_edges("read_csv", _route_after_read,  ["parse",     "build_result"])
    g.add_conditional_edges("parse",    _route_after_parse, ["summarize", "build_result"])
    g.add_edge("summarize",    "build_result")
    g.add_edge("build_result", END)

    return g.compile()


_CSV_GRAPH = _build_csv_graph()


# ════════════════════════════════════════════════════════════════════════════
# 5. CSVAgent — interface duy nhất được main.py gọi
# ════════════════════════════════════════════════════════════════════════════

class CSVAgent:
    """
    Sub-agent đọc file CSV và trả kết quả vào AgentState.worker_results.

    main.py gọi:  csv_agent.run(state)  →  {"worker_results": [result]}
    aggregate_node đọc worker_results  →  financial_summary
    TaxAgent tính thuế                 ←  financial_summary
    """

    def run(self, state: AgentState) -> dict:
        csv_path = state.get("csv_path") or ""
        if not csv_path:
            return {"errors": ["CSVAgent: thiếu csv_path trong state."]}

        final: CSVAgentState = _CSV_GRAPH.invoke({
            "csv_path": csv_path,
            "raw_csv":  None,
            "filename": None,
            "headers":  None,
            "rows":     None,
            "summary":  None,
            "result":   None,
            "errors":   [],
        })

        errors = [e for e in (final.get("errors") or []) if e]
        result = final.get("result") or {
            "source":   "csv_extractor",
            "csv_path": csv_path,
            "data":     {"headers": [], "row_count": 0, "summary": {}, "records": []},
        }

        if errors:
            logger.warning("[CSVAgent] Lỗi: %s", errors)
            return {"errors": errors, "worker_results": [result]}

        return {"worker_results": [result]}
