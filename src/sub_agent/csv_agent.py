"""
CSV Sub-Agent

Nhiệm vụ duy nhất: đọc file CSV → trích xuất dữ liệu → trả output có cấu trúc
để aggregate_node trong main.py tổng hợp vào financial_summary rồi tính thuế.

Output trả về (worker_results):
    {
      "source":   "csv_extractor",
      "csv_path": "...",
      "data": {
        "headers":   [...],
        "rows":      [...],
        "row_count": N,
        "summary": {
          "<tên_cột>": {"count": N, "sum": X, "min": Y, "max": Z, "avg": A}
        }
      }
    }
"""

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
    """Node 3 — Tính count/sum/min/max/avg cho từng cột số."""
    headers = state.get("headers") or []
    rows    = state.get("rows")    or []

    summary: dict[str, dict] = {}
    for col in headers:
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
    result  = {
        "source":   "csv_extractor",
        "csv_path": state["csv_path"],
        "data": {
            "headers":   state.get("headers") or [],
            "rows":      rows,
            "row_count": len(rows),
            "summary":   state.get("summary") or {},
        },
    }
    logger.info("[CSVAgent] Hoàn thành — %d dòng", len(rows))
    return {"result": result}


def _as_num(v: float) -> int | float:
    """Trả int nếu là số nguyên, float nếu có phần thập phân."""
    r = round(v, 2)
    return int(r) if r == int(r) else r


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


# ════════════════════════════════════════════════════════════════════════════
# 5. CSVAgent — interface duy nhất được main.py gọi
# ════════════════════════════════════════════════════════════════════════════

class CSVAgent:
    """
    Sub-agent đọc file CSV và trả kết quả vào AgentState.worker_results.

    main.py gọi:  csv_agent.run(state)  →  {"worker_results": [result]}
    aggregate_node đọc worker_results  →  financial_summary
    TaxCalculatorMCP tính thuế         ←  financial_summary
    """

    def run(self, state: AgentState) -> dict:
        csv_path = state.get("csv_path") or ""
        print(f"\n🤖[CSV Agent] Xử lý: {csv_path}")

        if not csv_path:
            return {"errors": ["CSVAgent: thiếu csv_path trong state."]}

        app = _build_csv_graph()
        final: CSVAgentState = app.invoke({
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
            "data":     {"headers": [], "rows": [], "row_count": 0, "summary": {}},
        }

        if errors:
            logger.warning("[CSVAgent] Lỗi: %s", errors)
            print(f"⚠️ [CSV Agent] {errors[0]}")
            return {"errors": errors, "worker_results": [result]}

        data = result["data"]
        print(f"✅[CSV Agent] {data['row_count']} dòng | {len(data['summary'])} cột số")
        return {"worker_results": [result]}


# ════════════════════════════════════════════════════════════════════════════
# 6. Test CLI — python -m src.sub_agent.csv_agent <file.csv>
# ════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    import json
    import sys

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]

    if len(sys.argv) < 2:
        print("Cách dùng: python -m src.sub_agent.csv_agent <đường_dẫn_file.csv>")
        sys.exit(1)

    # Chạy trực tiếp qua graph (không qua AgentState)
    _csv_path = sys.argv[1]
    _app      = _build_csv_graph()
    _final: CSVAgentState = _app.invoke({
        "csv_path": _csv_path,
        "raw_csv":  None,
        "filename": None,
        "headers":  None,
        "rows":     None,
        "summary":  None,
        "result":   None,
        "errors":   [],
    })

    _errors = [e for e in (_final.get("errors") or []) if e]
    _result = _final.get("result")

    wide = "=" * 65
    sep  = "-" * 65

    print("\n" + wide)
    print("  CSV SUB-AGENT — Test Output")
    print(wide)

    if _errors:
        print("\n  ❌ Lỗi:")
        for e in _errors:
            print(f"     • {e}")
        sys.exit(1)

    if not _result:
        print("  ❌ Không có kết quả.")
        sys.exit(1)

    _data    = _result["data"]
    _summary = _data.get("summary", {})

    print(f"\n  File     : {_result['csv_path']}")
    print(f"  Số dòng  : {_data['row_count']}")
    print(f"  Cột      : {', '.join(_data['headers'])}")

    if _summary:
        print(f"\n{sep}")
        print("  Thống kê cột số:")
        print(f"  {'Cột':<22} {'count':>6} {'sum':>15} {'min':>12} {'max':>12} {'avg':>12}")
        print("  " + "-" * 72)
        for col, stat in _summary.items():
            print(
                f"  {col:<22} {stat['count']:>6} "
                f"{stat['sum']:>15,} "
                f"{stat['min']:>12,} "
                f"{stat['max']:>12,} "
                f"{stat['avg']:>12,}"
            )
    else:
        print("\n  ⚠  Không có cột số nào.")

    print(f"\n{sep}")
    print("  JSON Output (format test.txt):")
    print(json.dumps(_result, ensure_ascii=False, indent=2))
    print(wide + "\n")
