"""
CSV Sub-Agent — LangGraph Edition


Cách chạy:
    python -m src.sub_agent.csv_agent [csv_path]
"""

from __future__ import annotations

import csv
import io
import json
import logging
import operator
import os
from pathlib import Path
from typing import Any, Optional

from langchain_openai import ChatOpenAI
from typing_extensions import Annotated, TypedDict

from langgraph.graph import StateGraph, START, END
from langgraph.types import Send

logger = logging.getLogger(__name__)


# ════════════════════════════════════════════════════════════════════════════
# 1. Mock data — fallback khi file thực không tồn tại (dev / demo)
# ════════════════════════════════════════════════════════════════════════════

MOCK_CSV_DATA: dict[str, str] = {
    "transactions_jan.csv": (
        "date,description,category,amount,currency\n"
        "2024-01-05,Mua văn phòng phẩm,Office Supplies,1500000,VND\n"
        "2024-01-08,Hóa đơn điện thoại,Utilities,850000,VND\n"
        "2024-01-10,Phần mềm kế toán (license),Software,5000000,VND\n"
        "2024-01-12,Tiếp khách hàng,Entertainment,2300000,VND\n"
        "2024-01-15,Mua thiết bị máy tính,Equipment,45000000,VND\n"
        "2024-01-18,Chi phí in ấn,Printing,600000,VND\n"
        "2024-01-22,Dịch vụ vận chuyển,Logistics,1200000,VND\n"
        "2024-01-28,Hóa đơn internet,Utilities,750000,VND\n"
    ),
    "sales_q1.csv": (
        "invoice_id,customer,product,quantity,unit_price,total,date\n"
        "INV-001,Công ty TNHH Minh Phát,Laptop Dell,2,35000000,70000000,2024-01-10\n"
        "INV-002,Công ty CP Thành Công,Màn hình Samsung,5,8500000,42500000,2024-01-15\n"
        "INV-003,Hộ kinh doanh Hoàng Anh,Bàn phím Logitech,10,1200000,12000000,2024-01-20\n"
        "INV-004,Công ty TNHH XYZ,Chuột không dây,8,450000,3600000,2024-01-25\n"
        "INV-005,Công ty CP ABC,Máy in HP,3,12000000,36000000,2024-02-01\n"
    ),
    "__default__": (
        "date,description,amount,currency,category\n"
        "2024-01-01,Giao dịch mặc định 1,5000000,VND,General\n"
        "2024-01-02,Giao dịch mặc định 2,3000000,VND,General\n"
        "2024-01-03,Giao dịch mặc định 3,7500000,VND,General\n"
    ),
}


# ════════════════════════════════════════════════════════════════════════════
# 2. CSVAgentState — nguồn sự thật duy nhất chạy xuyên suốt graph
# ════════════════════════════════════════════════════════════════════════════

class CSVAgentState(TypedDict):
    """
    State của CSV sub-agent graph.

    Trường dùng Annotated[list, operator.add] là "reducers":
    LangGraph cộng dồn kết quả từ nhiều node song song thay vì ghi đè.
    """
    # ── Input ───────────────────────────────────────────────────────────────
    csv_path: str

    # ── Sau read_csv_node ───────────────────────────────────────────────────
    raw_csv:  Optional[str]
    filename: Optional[str]

    # ── Sau parse_node ──────────────────────────────────────────────────────
    headers: Optional[list[str]]
    rows:    Optional[list[dict]]

    # ── Sau classify_node (LLM) ─────────────────────────────────────────────
    classification: Optional[dict]

    # ── Sau totals_node (math) ──────────────────────────────────────────────
    totals:      Optional[dict]
    grand_total: Optional[float]

    # ── Output cuối (build_result_node) ─────────────────────────────────────
    result: Optional[dict]

    # ── Diagnostics (reducer: cộng dồn từ mọi node) ─────────────────────────
    errors: Annotated[list[str], operator.add]


# ════════════════════════════════════════════════════════════════════════════
# 3. Node functions
# ════════════════════════════════════════════════════════════════════════════

def read_csv_node(state: CSVAgentState) -> dict:
    """
    Node 1 — Đọc nội dung CSV từ disk hoặc fallback sang mock data.

    Cập nhật state: raw_csv, filename
    """
    csv_path = state["csv_path"]
    path     = Path(csv_path)

    if path.exists() and path.is_file():
        logger.info("[CSVAgent:read] Đọc file thực: %s", csv_path)
        raw = path.read_text(encoding="utf-8-sig")
    else:
        filename = path.name
        logger.info("[CSVAgent:read] File không tồn tại, dùng mock: %s", filename)
        raw = MOCK_CSV_DATA.get(filename, MOCK_CSV_DATA["__default__"])

    if not raw or not raw.strip():
        return {"errors": [f"read_csv_node: File rỗng hoặc không đọc được: {csv_path}"]}

    return {
        "raw_csv":  raw,
        "filename": path.name,
    }


def parse_node(state: CSVAgentState) -> dict:
    """
    Node 2 — Parse chuỗi CSV thành (headers, rows).

    Cập nhật state: headers, rows
    """
    raw = state.get("raw_csv") or ""
    if not raw:
        return {"errors": ["parse_node: raw_csv rỗng, không thể parse."]}

    try:
        reader  = csv.DictReader(io.StringIO(raw.strip()))
        rows    = list(reader)
        headers = list(reader.fieldnames or [])
    except Exception as exc:
        return {"errors": [f"parse_node: Lỗi parse CSV: {exc}"]}

    logger.info(
        "[CSVAgent:parse] Đã đọc %d dòng, %d cột: %s",
        len(rows), len(headers), ", ".join(headers),
    )
    return {"headers": headers, "rows": rows}


def classify_node(state: CSVAgentState) -> dict:
    """
    Node 3a (song song) — Gọi LLM để phân loại CSV là doanh_thu hay chi_phi.

    Input  từ state: headers, rows, filename
    Output vào state: classification
    """
    headers  = state.get("headers") or []
    rows     = state.get("rows")    or []
    filename = state.get("filename") or "unknown.csv"

    if not headers or not rows:
        return {
            "classification": {
                "label":      "khong_ro",
                "label_vn":   "Không rõ",
                "confidence": "low",
                "reasoning":  "Không có dữ liệu để phân loại.",
            }
        }

    sample_text = json.dumps(rows[:5], ensure_ascii=False, indent=2)
    prompt = (
        "Bạn là chuyên gia kế toán. Hãy phân tích file CSV sau và xác định "
        "đây là file **doanh thu** (revenue) hay **chi phí** (expense).\n\n"
        f"Tên file: {filename}\n"
        f"Tiêu đề cột: {', '.join(headers)}\n"
        f"Dữ liệu mẫu (tối đa 5 dòng đầu):\n{sample_text}\n\n"
        "Trả lời CHÍNH XÁC theo định dạng JSON sau, không thêm bất kỳ text nào ngoài JSON:\n"
        '{\n'
        '  "label": "doanh_thu" hoặc "chi_phi" hoặc "khong_ro",\n'
        '  "label_vn": "Doanh thu" hoặc "Chi phí" hoặc "Không rõ",\n'
        '  "confidence": "high" hoặc "medium" hoặc "low",\n'
        '  "reasoning": "lý do ngắn gọn bằng tiếng Việt"\n'
        '}'
    )

    try:
        llm = ChatOpenAI(
            model=os.getenv("DEFAULT_MODEL_ID"),
            api_key=os.getenv("DEFAULT_API_KEY"),
            base_url=os.getenv("DEFAULT_BASE_URL"),
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
        )
        result = llm.invoke(prompt)
        raw_json = result.content or ""

        # Tách JSON nếu LLM bọc trong markdown code fence
        if "```" in raw_json:
            raw_json = raw_json.split("```")[1]
            if raw_json.startswith("json"):
                raw_json = raw_json[4:]

        clf = json.loads(raw_json.strip())

    except Exception as exc:
        logger.warning("[CSVAgent:classify] LLM thất bại: %s", exc)
        clf = {
            "label":      "khong_ro",
            "label_vn":   "Không rõ",
            "confidence": "low",
            "reasoning":  f"Lỗi LLM: {exc}",
        }

    logger.info(
        "[CSVAgent:classify] Phân loại: %s (confidence=%s)",
        clf.get("label_vn"), clf.get("confidence"),
    )
    return {"classification": clf}


def totals_node(state: CSVAgentState) -> dict:
    """
    Node 3b (song song) — Tính tổng (sum) của mỗi cột số.

    Input  từ state: headers, rows
    Output vào state: totals, grand_total
    """
    headers = state.get("headers") or []
    rows    = state.get("rows")    or []

    if not headers or not rows:
        return {"totals": {}, "grand_total": 0.0}

    totals: dict[str, float] = {}
    for col in headers:
        values: list[float] = []
        for row in rows:
            raw_val = str(row.get(col, "")).replace(",", "").strip()
            try:
                values.append(float(raw_val))
            except ValueError:
                pass
        if values:
            totals[col] = round(sum(values), 2)

    grand_total = max(totals.values(), default=0.0)

    logger.info(
        "[CSVAgent:totals] Tổng lớn nhất: %s VND | Cột số: %s",
        f"{grand_total:,.0f}",
        list(totals.keys()),
    )
    return {"totals": totals, "grand_total": grand_total}


def build_result_node(state: CSVAgentState) -> dict:
    """
    Node 4 — Gộp classification + totals thành output cuối có cấu trúc.

    Node này chỉ chạy sau khi CẢ HAI classify_node VÀ totals_node hoàn thành.
    (LangGraph tự đợi toàn bộ predecessors trước khi chạy node này.)

    Output vào state: result
    """
    headers       = state.get("headers")       or []
    rows          = state.get("rows")          or []
    classification = state.get("classification") or {
        "label": "khong_ro", "label_vn": "Không rõ",
        "confidence": "low", "reasoning": "Không có dữ liệu.",
    }
    totals      = state.get("totals")      or {}
    grand_total = state.get("grand_total") or 0.0
    csv_path    = state["csv_path"]

    result = {
        "source":         "csv_agent",
        "csv_path":       csv_path,
        "classification": classification,
        "totals":         totals,
        "grand_total":    grand_total,
        "data": {
            "headers":   headers,
            "rows":      rows,
            "row_count": len(rows),
        },
    }

    logger.info(
        "[CSVAgent:build] Hoàn thành — %d dòng | label=%s | grand_total=%s VND",
        len(rows),
        classification.get("label_vn", "?"),
        f"{grand_total:,.0f}",
    )
    return {"result": result}


# ════════════════════════════════════════════════════════════════════════════
# 4. Routing functions
# ════════════════════════════════════════════════════════════════════════════

def route_after_read(state: CSVAgentState) -> str:
    """Sau read: chỉ tiếp tục parse nếu đọc thành công."""
    if state.get("errors") or not state.get("raw_csv"):
        return END
    return "parse"


def route_after_parse(state: CSVAgentState) -> list[Send]:
    """
    Sau parse: fan-out song song tới classify (LLM) và totals (math).

    Cả hai node nhận cùng state snapshot, chạy độc lập,
    rồi LangGraph tự gộp kết quả vào state trước khi chạy build_result.
    """
    if not state.get("headers") or not state.get("rows"):
        # Parse thất bại — bỏ qua parallel, chuyển thẳng về build_result
        return [Send("build_result", state)]

    return [
        Send("classify", state),
        Send("totals",   state),
    ]


# ════════════════════════════════════════════════════════════════════════════
# 5. Graph builder
# ════════════════════════════════════════════════════════════════════════════

def build_csv_graph():
    """
    Xây dựng và compile StateGraph cho CSV sub-agent.

    Topology:
        START → read_csv → parse → [Send fan-out]
                                       ├── classify ──┐
                                       └── totals   ──┴── build_result → END

    Returns:
        CompiledGraph sẵn sàng invoke / stream.
    """
    graph = StateGraph(CSVAgentState)

    # ── Đăng ký nodes ───────────────────────────────────────────────────────
    graph.add_node("read_csv",     read_csv_node)
    graph.add_node("parse",        parse_node)
    graph.add_node("classify",     classify_node)
    graph.add_node("totals",       totals_node)
    graph.add_node("build_result", build_result_node)

    # ── Edges ────────────────────────────────────────────────────────────────
    # START → read_csv (luôn chạy)
    graph.add_edge(START, "read_csv")

    # read_csv → parse (nếu đọc OK) hoặc END (nếu lỗi)
    graph.add_conditional_edges("read_csv", route_after_read, ["parse", END])

    # parse → fan-out song song: classify + totals (via Send)
    graph.add_conditional_edges("parse", route_after_parse, ["classify", "totals", "build_result"])

    # classify và totals đều hội tụ về build_result
    # LangGraph tự đợi cả hai xong trước khi chạy build_result
    graph.add_edge("classify",     "build_result")
    graph.add_edge("totals",       "build_result")

    graph.add_edge("build_result", END)

    return graph.compile()


# ════════════════════════════════════════════════════════════════════════════
# 6. Public API — backward-compatible với supervisor_langgraph.py
# ════════════════════════════════════════════════════════════════════════════

def extract_csv(csv_path: str) -> dict:
    """
    Trích xuất và phân loại dữ liệu CSV tại *csv_path* bằng LangGraph pipeline.

    Backward-compatible với bản cũ: cùng input, cùng output format.

    Args:
        csv_path: Đường dẫn file CSV (thực hoặc tên mock).

    Returns:
        Dict với các khoá:
            source          – "csv_agent"
            csv_path        – đường dẫn gốc
            classification  – {"label", "label_vn", "confidence", "reasoning"}
            totals          – {column: tổng} cho các cột số
            grand_total     – tổng lớn nhất trong các cột số
            data            – {"headers", "rows", "row_count"}
    """
    logger.info("[CSVAgent] ▶ Bắt đầu pipeline LangGraph: %s", csv_path)

    app = build_csv_graph()

    initial_state: CSVAgentState = {
        "csv_path":       csv_path,
        "raw_csv":        None,
        "filename":       None,
        "headers":        None,
        "rows":           None,
        "classification": None,
        "totals":         None,
        "grand_total":    None,
        "result":         None,
        "errors":         [],
    }

    final_state: CSVAgentState = app.invoke(initial_state)

    errors = final_state.get("errors", [])
    if errors:
        logger.warning("[CSVAgent] Có lỗi trong pipeline: %s", errors)

    result = final_state.get("result")
    if result is None:
        # Fallback an toàn nếu graph kết thúc sớm do lỗi
        result = {
            "source":         "csv_agent",
            "csv_path":       csv_path,
            "classification": {
                "label": "khong_ro", "label_vn": "Không rõ",
                "confidence": "low", "reasoning": str(errors),
            },
            "totals":      {},
            "grand_total": 0.0,
            "data":        {"headers": [], "rows": [], "row_count": 0},
        }

    return result


def get_schema() -> dict:
    """Trả tool schema để Supervisor / MCP đăng ký."""
    return {
        "name": "csv_agent",
        "description": (
            "Nhận đường dẫn file CSV do người dùng upload, dùng LLM để phân loại "
            "file là doanh thu hay chi phí, sau đó tính tổng các cột số và trả "
            "kết quả có cấu trúc đầy đủ."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "csv_path": {
                    "type":        "string",
                    "description": "Đường dẫn đến file CSV cần xử lý",
                }
            },
            "required": ["csv_path"],
        },
    }


def get_graph_diagram() -> str:
    """
    Trả chuỗi Mermaid diagram của graph nội bộ.

    Ví dụ:
        print(get_graph_diagram())
    """
    return build_csv_graph().get_graph().draw_mermaid()


# ════════════════════════════════════════════════════════════════════════════
# 7. Demo CLI
# ════════════════════════════════════════════════════════════════════════════

class CSVAgent:
    """
    CSV Sub-agent: Phân loại doanh thu/chi phí và trích xuất tổng số từ file CSV.

    Tuân theo MiAI pattern — class với method run(state) -> dict.
    Nội bộ dùng LangGraph pipeline (đọc → parse → phân loại LLM + tổng số song song).
    """

    def run(self, state) -> dict:
        """LangGraph node — nhận state, trả dict update."""
        csv_path = state.get("csv_path") or ""
        print(f"\n[AUTO][CSV Agent] Xử lý file CSV: {csv_path}...")

        if not csv_path:
            print("[WARN] [CSV Agent] Thiếu csv_path.")
            return {"errors": ["CSVAgent: thiếu csv_path."]}

        result = extract_csv(csv_path)
        row_count = result.get("data", {}).get("row_count", "?")
        label     = result.get("classification", {}).get("label_vn", "N/A")
        print(f"[OK][CSV Agent] Hoàn thành — {row_count} dòng | Phân loại: {label}")
        return {"worker_results": [result]}


if __name__ == "__main__":
    import sys

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]

    csv_input = sys.argv[1] if len(sys.argv) > 1 else "sales_q1.csv"
    result    = extract_csv(csv_input)

    wide = "=" * 60
    sep  = "-" * 60

    print("\n" + wide)
    print(f"  CSV SUB-AGENT  [LangGraph Edition]")
    print(f"  File: {result['csv_path']}")
    print(wide)

    clf = result["classification"]
    print(f"\n  Phân loại : {clf['label_vn']}  [{clf['confidence']}]")
    print(f"  Lý do     : {clf['reasoning']}")

    print(f"\n{sep}")
    print("  Tổng các cột số:")
    for col, total in result["totals"].items():
        print(f"    {col:20s}: {total:>20,.2f}")

    print(f"\n  Grand Total: {result['grand_total']:>20,.2f}")
    print(f"  Số dòng    : {result['data']['row_count']}")

    print(f"\n{sep}")
    print("  GRAPH DIAGRAM (Mermaid):")
    print(get_graph_diagram())
    print(wide + "\n")
