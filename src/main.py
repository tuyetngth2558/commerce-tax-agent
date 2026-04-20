

import os
import sys
import uuid
import logging
from pathlib import Path
from typing import Any, Optional

from dotenv import load_dotenv
from langgraph.graph import StateGraph, END
from langgraph.types import Send
from langgraph.checkpoint.memory import MemorySaver
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage

from .agentState import AgentState
from .sub_agent.ocr_agent import OCRAgent
from .sub_agent.csv_agent import CSVAgent
from .sub_agent.tax_agent import TaxAgent

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# 2. INIT AGENTS
# ─────────────────────────────────────────────────────────────────────────────

ocr_agent = OCRAgent()          # Sub-agent 1: trích xuất hóa đơn từ ảnh
csv_agent = CSVAgent()          # Sub-agent 2: trích xuất file csv
tax_agent = TaxAgent()  # Sub-agent 3: tính VAT + CIT


# ─────────────────────────────────────────────────────────────────────────────
# 3. DEFINE NODES (wrappers → agent.run / tax_agent.calc_*)
# ─────────────────────────────────────────────────────────────────────────────

def ocr_node(state: AgentState) -> dict:
    return ocr_agent.run(state)


def csv_node(state: AgentState) -> dict:
    return csv_agent.run(state)


def _safe_float(value: Any, default: float = 0.0) -> float:
    """Convert value to float safely; return default when invalid."""
    try:
        if value is None:
            return default
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return default


def aggregate_node(state: AgentState) -> dict:
    """
    Gộp kết quả từ worker_results thành financial_summary.
    Chạy SAU KHI cả hai worker hoàn thành (LangGraph tự đợi).
    """
    results = state.get("worker_results", [])
    print(f"\n🤖[Aggregate] Gộp {len(results)} kết quả từ các worker...")

    summary: dict[str, Any] = {
        "total_revenue":  0.0,
        "total_expenses": 0.0,
        "ocr_detail":     None,
        "csv_detail":     None,
    }

    for result in results:
        if not isinstance(result, dict):
            continue
        source = result.get("source", "")

        if source == "image_ocr":
            data = result.get("data", {})
            # Ưu tiên schema mới (revenue/vat_tax), fallback về alias cũ (subtotal/vat_amount)
            revenue_total = _safe_float(data.get("revenue"), _safe_float(data.get("subtotal"), 0.0))
            vat_tax       = _safe_float(data.get("vat_tax"), _safe_float(data.get("vat_amount"), 0.0))
            total_amount  = _safe_float(data.get("total"), 0.0)

            summary["total_revenue"] += revenue_total
            summary["ocr_detail"] = {
                "vendor":         data.get("withholding_org_name") or data.get("vendor"),
                "invoice_number": data.get("document_no") or data.get("invoice_number"),
                "date":           data.get("issue_date") or data.get("date"),
                "subtotal":       revenue_total,
                "vat_amount":     vat_tax,
                "total":          total_amount,
                "currency":       data.get("currency", "VND"),
                "items":          data.get("items", []),
            }

        elif source == "csv_extractor":
            data = result.get("data", {})
            stat = data.get("summary", {})

            # Cột ưu tiên cho doanh thu (revenue)
            _REVENUE_COLS  = ("revenue_raw", "revenue", "sales", "doanh_thu")
            # Cột ưu tiên cho chi phí (expense)
            _EXPENSE_COLS  = ("amount", "total", "unit_price", "platform_fees",
                              "refunds", "expense", "chi_phi")

            revenue_total = 0.0
            for col in _REVENUE_COLS:
                if col in stat:
                    revenue_total = _safe_float(stat[col].get("sum", 0))
                    break

            expense_total = 0.0
            for col in _EXPENSE_COLS:
                if col in stat:
                    expense_total += _safe_float(stat[col].get("sum", 0))

            # Nếu không tìm được cột doanh thu, dùng cột số lớn nhất làm revenue
            if revenue_total == 0.0 and stat:
                revenue_total = max(
                    (_safe_float(v.get("sum", 0)) for v in stat.values()),
                    default=0.0,
                )

            summary["total_revenue"]  += revenue_total
            summary["total_expenses"] += expense_total
            summary["csv_detail"] = {
                "row_count":   data.get("row_count", 0) or len(data.get("records") or []),
                "columns":     data.get("headers", []),
                "expense_sum": expense_total,
                "totals": {col: v.get("sum", 0) for col, v in stat.items()},
            }

    summary["taxable_income"] = summary["total_revenue"] - summary["total_expenses"]
    print(
        f"✅[Aggregate] Doanh thu: {summary['total_revenue']:,.0f} | "
        f"Chi phí: {summary['total_expenses']:,.0f} | "
        f"Chịu thuế: {summary['taxable_income']:,.0f} VND"
    )
    return {"financial_summary": summary}


def calc_vat_node(state: AgentState) -> dict:
    return tax_agent.calc_vat(state)


def calc_cit_node(state: AgentState) -> dict:
    return tax_agent.calc_cit(state)


# ─────────────────────────────────────────────────────────────────────────────
# 4. DEFINE ROUTING
# ─────────────────────────────────────────────────────────────────────────────

def route_to_workers(state: AgentState) -> list[Send]:
    """Fan-out song song: gửi state tới OCR và/hoặc CSV worker."""
    sends = []
    if state.get("image_path"):
        sends.append(Send("ocr_worker", state))
    if state.get("csv_path"):
        sends.append(Send("csv_worker", state))
    if not sends:
        print("⚠️ [Router] Không có input nào (image_path hoặc csv_path)!")
    return sends


def route_after_aggregate(state: AgentState) -> str:
    """Tính VAT nếu có doanh thu dương, ngược lại kết thúc."""
    if (state.get("financial_summary") or {}).get("total_revenue", 0.0) > 0:
        return "calc_vat"
    print("ℹ️ [Router] Doanh thu = 0 → bỏ qua tính thuế.")
    return END


def route_after_vat(state: AgentState) -> str:
    """Tính CIT nếu có lợi nhuận dương, ngược lại kết thúc."""
    if (state.get("financial_summary") or {}).get("taxable_income", 0.0) > 0:
        return "calc_cit"
    print("ℹ️ [Router] Thu nhập chịu thuế ≤ 0 → bỏ qua CIT.")
    return END


# ─────────────────────────────────────────────────────────────────────────────
# 5. BUILD GRAPH — nhận node + routing functions làm param (MiAI pattern)
# ─────────────────────────────────────────────────────────────────────────────

def build_graph(
    _ocr_node,
    _csv_node,
    _aggregate_node,
    _calc_vat_node,
    _calc_cit_node,
    _route_to_workers,
    _route_after_aggregate,
    _route_after_vat,
    checkpointer=None,
):
    """
    Lắp ráp và compile LangGraph StateGraph.

    Topology:
        START → route_to_workers (Send fan-out)
             ├──→ ocr_worker  ─┐
             └──→ csv_worker  ─┴→ aggregate → calc_vat → calc_cit → END

    Args:
        checkpointer: MemorySaver | SqliteSaver | None.
                      Khi có checkpointer, mỗi node lưu snapshot sau khi chạy.

    Returns:
        CompiledGraph sẵn sàng invoke / stream.
    """
    from langgraph.graph import START

    workflow = StateGraph(AgentState)

    # --- Nodes ---
    workflow.add_node("ocr_worker", _ocr_node)
    workflow.add_node("csv_worker", _csv_node)
    workflow.add_node("aggregate",  _aggregate_node)
    workflow.add_node("calc_vat",   _calc_vat_node)
    workflow.add_node("calc_cit",   _calc_cit_node)

    # --- Entry + fan-out ---
    workflow.add_conditional_edges(START, _route_to_workers, ["ocr_worker", "csv_worker"])

    # --- Sequential after fan-in ---
    workflow.add_edge("ocr_worker", "aggregate")
    workflow.add_edge("csv_worker", "aggregate")
    workflow.add_conditional_edges("aggregate", _route_after_aggregate, ["calc_vat", END])
    workflow.add_conditional_edges("calc_vat",  _route_after_vat,       ["calc_cit", END])
    workflow.add_edge("calc_cit", END)

    return workflow.compile(checkpointer=checkpointer)


def _build_prompt(result: dict[str, Any]) -> str:
    """Xây dựng prompt từ pipeline result để gửi LLM."""
    summary = result.get("financial_summary", {})
    taxes   = result.get("tax_calculations", {})
    inputs  = result.get("inputs", {})
    errors  = result.get("errors", [])

    ocr = summary.get("ocr_detail") or {}
    csv = summary.get("csv_detail") or {}
    clf = csv.get("classification") or {}
    vat = taxes.get("vat") or {}
    cit = taxes.get("corporate_income_tax") or {}

    def fmt(v: Any) -> str:
        try:
            return f"{float(v):,.0f} VND"
        except (TypeError, ValueError):
            return str(v)

    ocr_block = ""
    if ocr:
        items = "\n".join(
            f"      • {it.get('description', '?')}: {fmt(it.get('amount', 0))}"
            for it in (ocr.get("items") or [])
        )
        ocr_block = f"""
[KẾT QUẢ OCR — HÓA ĐƠN ẢNH]
  Nhà cung cấp   : {ocr.get('vendor', 'N/A')}
  Số hóa đơn     : {ocr.get('invoice_number', 'N/A')}
  Ngày           : {ocr.get('date', 'N/A')}
  Doanh thu      : {fmt(ocr.get('subtotal', 0))}
  VAT trên HĐ    : {fmt(ocr.get('vat_amount', 0))}
  Tổng HĐ        : {fmt(ocr.get('total', 0))}
  Danh mục hàng:
{items}"""

    csv_block = ""
    if csv:
        cols   = ", ".join(csv.get("columns") or [])
        totals = "\n".join(
            f"      • {col}: {fmt(val)}"
            for col, val in (csv.get("totals") or {}).items()
        )
        clf_lines = ""
        if clf:
            clf_lines = (
                f"  Phân loại LLM  : {clf.get('label_vn', 'N/A')} [{clf.get('confidence', '?')}]\n"
                f"  Lý do          : {clf.get('reasoning', 'N/A')}\n"
            )
        csv_block = f"""
[KẾT QUẢ CSV — FILE GIAO DỊCH]
{clf_lines}  Số dòng        : {csv.get('row_count', 0)}
  Các cột        : {cols}
  Tổng cột số:
{totals}
  Tổng chi phí   : {fmt(csv.get('expense_sum', 0))}"""

    tax_block = ""
    if vat and "error" not in vat:
        tax_block += f"""
[KẾT QUẢ THUẾ — TAX AGENT]
  VAT ({int(vat.get('rate', 0.10) * 100)}%):
    Cơ sở tính thuế : {fmt(vat.get('subtotal', 0))}
    Tiền thuế VAT   : {fmt(vat.get('tax_amount', 0))}
    Tổng sau thuế   : {fmt(vat.get('total_after_tax', 0))}"""
    if "note" in cit:
        tax_block += f"\n  CIT: {cit['note']}"
    elif cit and "error" not in cit:
        tax_block += f"""
  CIT ({int(cit.get('rate', 0.20) * 100)}%):
    Thu nhập chịu thuế : {fmt(cit.get('taxable_income', 0))}
    Tiền thuế TNDN     : {fmt(cit.get('tax_amount', 0))}
    Thu nhập sau thuế  : {fmt(cit.get('net_income', 0))}"""

    error_block = ""
    if errors:
        error_block = "\n[CẢNH BÁO]\n" + "\n".join(f"  ! {e}" for e in errors)

    return f"""Bạn là chuyên gia tài chính kế toán cao cấp tại Việt Nam.
Dưới đây là dữ liệu tài chính trích xuất tự động từ hệ thống AI đa agent:

Nguồn dữ liệu:
  • Ảnh hóa đơn : {inputs.get('image_path') or '(không có)'}
  • File CSV    : {inputs.get('csv_path') or '(không có)'}
{ocr_block}
{csv_block}
[TÓM TẮT TÀI CHÍNH]
  Tổng doanh thu     : {fmt(summary.get('total_revenue', 0))}
  Tổng chi phí       : {fmt(summary.get('total_expenses', 0))}
  Thu nhập chịu thuế : {fmt(summary.get('taxable_income', 0))}
{tax_block}
{error_block}

Nhiệm vụ: Viết **báo cáo tổng hợp tài chính chuyên nghiệp** bằng tiếng Việt, gồm:
1. **Tổng quan** — doanh thu, chi phí, lợi nhuận.
2. **Phân tích doanh thu** — chi tiết từ hóa đơn OCR.
3. **Phân tích chi phí** — chi tiết từ file CSV.
4. **Nghĩa vụ thuế** — VAT và thuế TNDN phải nộp.
5. **Khuyến nghị** — 2–3 khuyến nghị thực tiễn.

Viết súc tích, rõ ràng, có số liệu. Dùng Markdown."""


def synthesize_with_llm(pipeline_result: dict[str, Any]) -> str:
    """Gọi LLM để tổng hợp kết quả pipeline thành báo cáo Markdown."""
    logger.info("[Main] Gọi LLM synthesis — model: %s", os.getenv("DEFAULT_MODEL_ID"))
    try:
        llm = ChatOpenAI(
            model=os.getenv("DEFAULT_MODEL_ID"),
            api_key=os.getenv("DEFAULT_API_KEY"),
            base_url=os.getenv("DEFAULT_BASE_URL"),
        )
        messages = [
            SystemMessage(content=(
                "Bạn là chuyên gia tài chính kế toán tại Việt Nam. "
                "Trả lời bằng tiếng Việt, dùng Markdown, chuyên nghiệp và súc tích."
            )),
            HumanMessage(content=_build_prompt(pipeline_result)),
        ]
        response = llm.invoke(messages)
        report   = response.content or ""
        logger.info("[Main] LLM hoàn tất — %d ký tự", len(report))
        return report
    except Exception as exc:
        logger.error("[Main] LLM thất bại: %s", exc)
        return f"⚠️ Không thể tổng hợp bằng LLM: {exc}"


# ─────────────────────────────────────────────────────────────────────────────
# 7. MAIN — logic tổng quát
# ─────────────────────────────────────────────────────────────────────────────

def main(
    image_path:    Optional[str] = None,
    csv_path:      Optional[str] = None,
    use_streaming: bool          = False,
) -> dict[str, Any]:
    """
    Hàm tổng quát: khởi tạo pipeline → chạy → tổng hợp LLM → trả kết quả.

    csv_path là BẮT BUỘC — pipeline không chạy nếu không có file CSV thực.
    image_path là TÙY CHỌN — nếu có thì chạy OCR song song với CSV.

    Bước 1: Chạy LangGraph (invoke hoặc stream)
    Bước 2: Đọc lịch sử checkpoint
    Bước 3: LLM tổng hợp báo cáo Markdown
    """
    if not csv_path:
        raise ValueError("csv_path là bắt buộc. Vui lòng cung cấp file CSV.")
    if not Path(csv_path).is_file():
        raise FileNotFoundError(f"File CSV không tìm thấy: '{csv_path}'")
    if image_path and not Path(image_path).is_file():
        logger.warning("[Main] Không tìm thấy ảnh '%s' — bỏ qua OCR.", image_path)
        image_path = None

    # ── Checkpoint (MemorySaver mặc định, per-run) ───────────────────────────
    checkpointer = MemorySaver()
    thread_id    = str(uuid.uuid4())
    config       = {"configurable": {"thread_id": thread_id}}

    # ── Compile graph (inject nodes + routing như MiAI pattern) ─────────────
    app = build_graph(
        ocr_node,
        csv_node,
        aggregate_node,
        calc_vat_node,
        calc_cit_node,
        route_to_workers,
        route_after_aggregate,
        route_after_vat,
        checkpointer=checkpointer,
    )

    initial_state: AgentState = {
        "image_path":        image_path,
        "csv_path":          csv_path,
        "worker_results":    [],
        "financial_summary": None,
        "vat_result":        None,
        "cit_result":        None,
        "errors":            [],
    }

    print(f"\n🤖Starting Multi-Agent Financial Pipeline — thread_id: {thread_id[:8]}...")

    # ── Bước 1: Chạy pipeline ────────────────────────────────────────────────
    if use_streaming:
        print("\n  [STREAMING] Tiến trình pipeline:")
        for chunk in app.stream(initial_state, config=config, stream_mode="updates"):
            for node_name, update in chunk.items():
                print(f"    ✓ [{node_name:15s}] → {list(update.keys())}")
        final_state = app.get_state(config).values
    else:
        final_state = app.invoke(initial_state, config=config)

    # ── Bước 2: Đọc lịch sử checkpoint ──────────────────────────────────────
    history = list(app.get_state_history(config))

    # ── Chuẩn hoá output ─────────────────────────────────────────────────────
    fs  = final_state.get("financial_summary") or {}
    tax: dict[str, Any] = {}
    if final_state.get("vat_result"):
        tax["vat"] = final_state["vat_result"]
    if final_state.get("cit_result"):
        tax["corporate_income_tax"] = final_state["cit_result"]
    elif fs.get("taxable_income", 0.0) <= 0:
        tax["corporate_income_tax"] = {"note": "Thu nhập chịu thuế ≤ 0, không tính CIT."}

    errors = final_state.get("errors", [])
    pipeline_result = {
        "thread_id":         thread_id,
        "status":            "partial" if errors else "success",
        "inputs":            {"image_path": image_path, "csv_path": csv_path},
        "financial_summary": fs,
        "tax_calculations":  tax,
        "errors":            errors,
    }

    print(f"\n😴 Pipeline hoàn tất — status: {pipeline_result['status']} | checkpoints: {len(history)}")

    # ── Bước 3: LLM tổng hợp ────────────────────────────────────────────────
    print("\n🤖[Main] Tổng hợp kết quả bằng LLM...")
    llm_report = synthesize_with_llm(pipeline_result)

    return {
        "pipeline_result":  pipeline_result,
        "llm_report":       llm_report,
        "thread_id":        thread_id,
        "checkpoint_steps": len(history),
        "app":              app,          # trả về để caller dùng resume nếu cần
    }


# ─────────────────────────────────────────────────────────────────────────────
# 8. CONSOLE OUTPUT
# ─────────────────────────────────────────────────────────────────────────────

def _print_output(result: dict[str, Any]) -> None:
    """In kết quả cuối ra console."""
    pipeline = result["pipeline_result"]
    summary  = pipeline.get("financial_summary", {})
    taxes    = pipeline.get("tax_calculations", {})
    wide     = "=" * 70
    sep      = "-" * 70

    print("\n" + wide)
    print("  HỆ THỐNG PHÂN TÍCH TÀI CHÍNH — MULTI-AGENT LANGGRAPH")
    print(wide)

    inputs = pipeline.get("inputs", {})
    print(f"\n  Ảnh hóa đơn  : {inputs.get('image_path') or '(không có)'}")
    print(f"  File CSV      : {inputs.get('csv_path') or '(không có)'}")
    print(f"  Trạng thái    : {pipeline.get('status', 'unknown').upper()}")
    print(f"  Thread ID     : {result.get('thread_id', 'N/A')}")
    print(f"  Checkpoints   : {result.get('checkpoint_steps', 0)} snapshot")

    if pipeline.get("errors"):
        print("\n  ⚠ Cảnh báo:")
        for err in pipeline["errors"]:
            print(f"    • {err}")

    print("\n" + sep)
    print("  SỐ LIỆU THÔ")
    print(sep)
    print(f"  Tổng doanh thu     : {summary.get('total_revenue', 0):>18,.0f} VND")
    print(f"  Tổng chi phí       : {summary.get('total_expenses', 0):>18,.0f} VND")
    print(f"  Thu nhập chịu thuế : {summary.get('taxable_income', 0):>18,.0f} VND")

    vat = taxes.get("vat") or {}
    if vat and "error" not in vat:
        print(f"  Thuế VAT phải nộp  : {vat.get('tax_amount', 0):>18,.0f} VND")

    cit = taxes.get("corporate_income_tax") or {}
    if cit and "note" not in cit and "error" not in cit:
        print(f"  Thuế TNDN phải nộp : {cit.get('tax_amount', 0):>18,.0f} VND")
        print(f"  Lợi nhuận sau thuế : {cit.get('net_income', 0):>18,.0f} VND")

    print("\n" + sep)
    print("  BÁO CÁO TỔNG HỢP (LLM)")
    print(sep + "\n")
    print(result["llm_report"])
    print("\n" + wide + "\n")


# ─────────────────────────────────────────────────────────────────────────────
# ENTRY POINT
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]

    _stream  = "--stream"  in sys.argv
    _diagram = "--diagram" in sys.argv

    # ── Diagram mode: không cần file input ──────────────────────────────────
    if _diagram:
        _tmp_app = build_graph(
            ocr_node, csv_node, aggregate_node,
            calc_vat_node, calc_cit_node,
            route_to_workers, route_after_aggregate, route_after_vat,
        )
        _mermaid = _tmp_app.get_graph().draw_mermaid()

        # Xuất ra console
        print("\n[GRAPH DIAGRAM — paste vào https://mermaid.live]")
        print(_mermaid)

        # Xuất ra file graph_diagram.md
        _diagram_path = Path(__file__).parent.parent / "graph_diagram.md"
        _diagram_path.write_text(
            f"# Multi-Agent Financial Pipeline — Graph Diagram\n\n"
            f"```mermaid\n{_mermaid}\n```\n",
            encoding="utf-8",
        )
        print(f"\n✅ Diagram đã lưu vào: {_diagram_path}")
        sys.exit(0)

    # ── Auto-detect file type từ extension trong args ────────────────────────
    _IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".tif"}
    _image: Optional[str] = None
    _csv:   Optional[str] = None

    for arg in sys.argv[1:]:
        if arg.startswith("--"):
            continue
        ext = Path(arg).suffix.lower()
        if ext == ".csv":
            _csv = arg
        elif ext in _IMAGE_EXTS:
            _image = arg

    # ── CSV là BẮT BUỘC — hỏi vòng lặp cho đến khi có file hợp lệ ──────────
    while not _csv or not Path(_csv).is_file():
        if _csv and not Path(_csv).is_file():
            print(f"  ⚠  Không tìm thấy file: '{_csv}'")
        _csv = input("📂 Nhập đường dẫn file CSV (bắt buộc): ").strip()
        if not _csv:
            print("  ⚠  Đường dẫn không được để trống.")
            _csv = None

    # ── Ảnh hóa đơn là TÙY CHỌN ─────────────────────────────────────────────
    if not _image:
        _inp = input("📷 Nhập đường dẫn ảnh hóa đơn (Enter để bỏ qua): ").strip()
        if _inp and Path(_inp).is_file():
            _image = _inp
        elif _inp:
            print(f"  ⚠  Không tìm thấy ảnh '{_inp}' — bỏ qua OCR.")

    final = main(image_path=_image, csv_path=_csv, use_streaming=_stream)
    _print_output(final)

    # Hiển thị lịch sử checkpoint
    _app     = final.get("app")
    _tid     = final["thread_id"]
    _config  = {"configurable": {"thread_id": _tid}}
    _history = list(_app.get_state_history(_config)) if _app else []
    if _history:
        print("\n[CHECKPOINT HISTORY]")
        for h in reversed(_history):
            step   = h.metadata.get("step", "?") if h.metadata else "?"
            status = "✓ DONE" if not h.next else f"→ {list(h.next)}"
            keys   = [k for k, v in h.values.items() if v is not None]
            print(f"  step {step:>2} | {status:20s} | {keys}")

