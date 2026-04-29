"""
Supervisor Agent System
=======================
Kiến trúc:

    Người dùng
        │  (image_path, csv_path)
        ▼
  SupervisorAgent          ← điều phối, route, trace, tổng hợp
    ├─ OCRWorkerAgent      ← nhận ảnh → OCR → trả kết quả hóa đơn
    ├─ CSVWorkerAgent      ← nhận CSV → parser → trả kết quả giao dịch
    └─ MCPClient
           └─ MCPServer
                └─ tax_calculator  ← tính VAT + CIT từ số liệu tổng hợp

Quy trình chạy (SupervisorAgent.run_with_files):
    1. Gửi ảnh  → OCRWorkerAgent  → nhận AgentMessage phản hồi
    2. Gửi CSV  → CSVWorkerAgent  → nhận AgentMessage phản hồi
    3. Tổng hợp kết quả từ 2 worker (doanh thu, chi phí)
    4. Gọi MCP tool tính VAT (trên doanh thu) + CIT (trên lợi nhuận)
    5. Trả báo cáo JSON đầy đủ kèm trace

Cách chạy nhanh:
    python -m src.supervisor_agent
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from typing import Any, Callable, Optional

# from ..mocks.mock_llm import get_openai_client
# client = get_openai_client()
from .sub_agent.ocr_agent import OCRAgent
from .sub_agent.csv_agent import extract_csv
from ..mcp_tools.tax_calculator import run_tax_calculation

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


# ════════════════════════════════════════════════════════════════════════════
# 1. AgentMessage — "phong bì" chuẩn trao đổi giữa các agent
# ════════════════════════════════════════════════════════════════════════════

@dataclass
class AgentMessage:
    """
    Gói tin có cấu trúc truyền giữa các agent.

    Trường hợp gửi đi (Supervisor → Worker):
        sender   = "Supervisor"
        receiver = tên worker
        task     = mô tả ngắn nhiệm vụ
        context  = {"image_path": "..."} hoặc {"csv_path": "..."}

    Trường hợp phản hồi (Worker → Supervisor):
        sender   = tên worker
        receiver = "Supervisor"
        task     = giữ nguyên task gốc (để trace rõ ràng)
        context  = {"result": <dict kết quả>, "original_context": <context cũ>}
    """
    sender: str
    receiver: str
    task: str
    context: dict = field(default_factory=dict)
    expected_output_format: str = "json"

    def to_dict(self) -> dict[str, Any]:
        """Chuyển sang dict để ghi trace log."""
        return {
            "sender": self.sender,
            "receiver": self.receiver,
            "task": self.task,
            "context": self.context,
            "expected_output_format": self.expected_output_format,
        }


# ════════════════════════════════════════════════════════════════════════════
# 2. WorkerAgent base — agent làm việc chuyên biệt
# ════════════════════════════════════════════════════════════════════════════

class WorkerAgent:
    """
    Agent chuyên môn — nhận AgentMessage, xử lý, trả AgentMessage.

    Subclass phải override `process()` để gọi tool tương ứng.
    `llm_fn` là hàm LLM (str→str) dùng cho bước suy luận/tóm tắt nếu cần.
    """

    def __init__(
        self,
        name: str,
        specialty: str,
        llm_fn: Callable[[str], str],
    ) -> None:
        self.name = name
        self.specialty = specialty
        self.llm_fn = llm_fn

    # ------------------------------------------------------------------
    def get_capability_description(self) -> str:
        """
        Trả mô tả khả năng, dùng bởi Supervisor để route task.

        Ví dụ: "OCRAgent: Specializes in nhận ảnh hóa đơn và OCR."
        """
        return f"{self.name}: Specializes in {self.specialty}."

    # ------------------------------------------------------------------
    def process(self, message: AgentMessage) -> AgentMessage:
        """
        Xử lý message → trả message phản hồi.

        Base class gọi llm_fn với prompt đơn giản.
        Subclass override để gọi tool thực tế.
        """
        prompt = (
            f"Task: {message.task}\n"
            f"Context: {json.dumps(message.context, ensure_ascii=False)}"
        )
        llm_result = self.llm_fn(prompt)
        return AgentMessage(
            sender=self.name,
            receiver=message.sender,
            task=message.task,
            context={
                "result": llm_result,
                "original_context": message.context,
            },
        )


# ════════════════════════════════════════════════════════════════════════════
# 3. Các Worker cụ thể
# ════════════════════════════════════════════════════════════════════════════

class OCRWorkerAgent(WorkerAgent):
    """
    Worker OCR: nhận đường dẫn ảnh hóa đơn → gọi run_ocr() → trả kết quả.

    Dữ liệu vào (message.context):
        {"image_path": "invoice_001.jpg"}

    Dữ liệu ra (response.context["result"]):
        {"source": "image_ocr", "image_path": ..., "data": {vendor, items, subtotal, ...}}
    """

    def process(self, message: AgentMessage) -> AgentMessage:
        image_path = message.context.get("image_path", "")

        logger.info("[OCRWorkerAgent] Nhận task — ảnh: %s", image_path)

        if not image_path:
            result: Any = {"error": "Thiếu image_path trong context."}
        else:
            result = run_ocr(image_path)           # ← gọi OCR subagent

        logger.info("[OCRWorkerAgent] Hoàn thành — vendor: %s",
                    result.get("data", {}).get("vendor", "N/A") if isinstance(result, dict) else "error")

        return AgentMessage(
            sender=self.name,
            receiver=message.sender,
            task=message.task,
            context={"result": result, "original_context": message.context},
        )


class CSVWorkerAgent(WorkerAgent):
    """
    Worker CSV: nhận đường dẫn CSV → gọi extract_csv() → trả kết quả.

    Dữ liệu vào (message.context):
        {"csv_path": "transactions_jan.csv"}

    Dữ liệu ra (response.context["result"]):
        {"source": "csv_extractor", "csv_path": ..., "data": {headers, rows, summary, ...}}
    """

    def process(self, message: AgentMessage) -> AgentMessage:
        csv_path = message.context.get("csv_path", "")

        logger.info("[CSVWorkerAgent] Nhận task — CSV: %s", csv_path)

        if not csv_path:
            result: Any = {"error": "Thiếu csv_path trong context."}
        else:
            result = extract_csv(csv_path)         # ← gọi CSV subagent

        row_count = (
            result.get("data", {}).get("row_count", "?")
            if isinstance(result, dict) else "error"
        )
        logger.info("[CSVWorkerAgent] Hoàn thành — %s dòng", row_count)

        return AgentMessage(
            sender=self.name,
            receiver=message.sender,
            task=message.task,
            context={"result": result, "original_context": message.context},
        )


# ════════════════════════════════════════════════════════════════════════════
# 4. MCP Server & Client — lớp gọi tool bên ngoài
# ════════════════════════════════════════════════════════════════════════════

class MCPServer:
    """
    Server đăng ký và thực thi các tool.

    Hoạt động như "hộp công cụ": agent đăng ký tool một lần,
    sau đó bất kỳ client nào cũng có thể gọi qua tên.

    Ví dụ:
        server.register_tool("tax_calculator", run_tax_calculation)
        server.call_tool("tax_calculator", {"tax_type": "vat", "amount": 1_000_000})
    """

    def __init__(self, name: str = "mcp-server") -> None:
        self.name = name
        self._tools: dict[str, Callable[..., Any]] = {}

    def register_tool(self, name: str, func: Callable[..., Any]) -> None:
        """Đăng ký một callable tool vào registry."""
        logger.info("[MCPServer:%s] Đăng ký tool: %s", self.name, name)
        self._tools[name] = func

    def call_tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        """
        Gọi tool đã đăng ký với keyword arguments.

        Raises:
            KeyError: nếu tool chưa được đăng ký.
        """
        if name not in self._tools:
            raise KeyError(f"[MCPServer] Tool '{name}' chưa được đăng ký. "
                           f"Các tool hiện có: {self.list_tools()}")
        logger.info("[MCPServer:%s] Gọi tool '%s' args=%s", self.name, name, args)
        return self._tools[name](**args)

    def list_tools(self) -> list[str]:
        """Trả danh sách tên các tool đã đăng ký."""
        return list(self._tools.keys())


class MCPClient:
    """
    Client giao tiếp với MCPServer.

    Agent không import tool trực tiếp; thay vào đó gọi qua client,
    giúp tách biệt "suy luận" (agent) và "thực thi" (tool server).
    """

    def __init__(self, server: MCPServer) -> None:
        self.server = server

    def list_tools(self) -> list[str]:
        """Liệt kê tool từ server."""
        return self.server.list_tools()

    def use_tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        """Gọi tool trên server và trả kết quả."""
        return self.server.call_tool(name, args)


# ════════════════════════════════════════════════════════════════════════════
# 5. SupervisorAgent — não điều phối trung tâm
# ════════════════════════════════════════════════════════════════════════════

class SupervisorAgent:
    """
    Điều phối nhiều WorkerAgent, tổng hợp kết quả, gọi MCP tool.

    Sơ đồ nội bộ:
        run_with_files(image_path, csv_path)
            │
            ├─ _send_task(OCRWorkerAgent,  context={"image_path": ...})
            ├─ _send_task(CSVWorkerAgent,  context={"csv_path": ...})
            │
            ├─ _aggregate([ocr_response, csv_response])
            │       → financial_summary (revenue, expenses, taxable_income)
            │
            └─ mcp_client.use_tool("tax_calculator", ...)  ×2
                    → vat_result + cit_result
    """

    SUPERVISOR_NAME = "Supervisor"

    def __init__(
        self,
        workers: list[WorkerAgent],
        llm_fn: Callable[[str], str],
        mcp_client: Optional[MCPClient] = None,
    ) -> None:
        # Lưu worker theo tên để tra cứu nhanh
        self._workers: dict[str, WorkerAgent] = {w.name: w for w in workers}
        self.llm_fn = llm_fn
        self.mcp_client = mcp_client

        # Trace: danh sách tất cả message gửi/nhận (để debug, audit)
        self._trace: list[dict] = []

        # Đếm số lần mỗi worker được gọi
        self._worker_call_counts: dict[str, int] = {w.name: 0 for w in workers}

    # ── Routing ──────────────────────────────────────────────────────────

    def route(self, task: str) -> WorkerAgent:
        """
        Chọn worker phù hợp nhất cho task dựa trên keyword overlap.

        Cách hoạt động:
            - Tách task thành tập từ khóa.
            - So sánh với `get_capability_description()` của từng worker.
            - Worker có nhiều từ chung nhất được chọn.
            - Hòa / không có overlap → worker đầu tiên.
        """
        task_words = set(task.lower().split())
        best: Optional[WorkerAgent] = None
        best_score = -1

        for worker in self._workers.values():
            desc_words = set(worker.get_capability_description().lower().split())
            score = len(task_words & desc_words)
            logger.debug("[Supervisor.route] %s score=%d", worker.name, score)
            if score > best_score:
                best_score = score
                best = worker

        chosen = best or next(iter(self._workers.values()))
        logger.info("[Supervisor.route] Task='%s' → %s (score=%d)",
                    task[:60], chosen.name, best_score)
        return chosen

    # ── Gửi một task tới worker cụ thể ───────────────────────────────────

    def _send_task(self, worker: WorkerAgent, task: str, context: dict) -> AgentMessage:
        """
        Đóng gói AgentMessage, gửi tới worker, lưu trace, trả phản hồi.
        """
        outgoing = AgentMessage(
            sender=self.SUPERVISOR_NAME,
            receiver=worker.name,
            task=task,
            context=context,
        )
        self._trace.append(outgoing.to_dict())
        logger.info("[Supervisor] → %s | task: %s", worker.name, task)

        response = worker.process(outgoing)            # ← worker thực sự làm việc

        self._trace.append(response.to_dict())
        self._worker_call_counts[worker.name] += 1

        logger.info("[Supervisor] ← %s | phản hồi nhận được", worker.name)
        return response

    # ── Tổng hợp kết quả từ các worker ────────────────────────────────────

    def aggregate_results(self, responses: list[AgentMessage]) -> dict:
        """
        Gộp kết quả từ nhiều worker thành một bản tóm tắt tài chính.

        Logic:
            - Kết quả OCR   → lấy `subtotal` làm doanh thu (revenue)
            - Kết quả CSV   → lấy tổng cột amount/total làm chi phí (expenses)
            - taxable_income = revenue - expenses
        """
        summary: dict = {
            "total_revenue": 0.0,
            "total_expenses": 0.0,
            "ocr_detail": None,
            "csv_detail": None,
        }

        for resp in responses:
            result = resp.context.get("result", {})
            if not isinstance(result, dict):
                continue

            source = result.get("source", "")

            # ── OCR result ──
            if source == "image_ocr":
                data = result.get("data", {})
                subtotal = float(data.get("subtotal", 0))
                summary["total_revenue"] += subtotal
                summary["ocr_detail"] = {
                    "vendor":         data.get("vendor"),
                    "invoice_number": data.get("invoice_number"),
                    "date":           data.get("date"),
                    "subtotal":       subtotal,
                    "vat_amount":     data.get("vat_amount", 0),
                    "total":          data.get("total", 0),
                    "currency":       data.get("currency", "VND"),
                    "items":          data.get("items", []),
                }

            # ── CSV result ──
            elif source == "csv_extractor":
                data = result.get("data", {})
                stat = data.get("summary", {})
                expense_total = 0.0
                for col_name in ("amount", "total", "unit_price"):
                    if col_name in stat:
                        expense_total = float(stat[col_name].get("sum", 0))
                        break
                summary["total_expenses"] += expense_total
                summary["csv_detail"] = {
                    "row_count":    data.get("row_count", 0),
                    "columns":      data.get("headers", []),
                    "expense_sum":  expense_total,
                    "column_stats": stat,
                }

        summary["taxable_income"] = (
            summary["total_revenue"] - summary["total_expenses"]
        )
        return summary

    # ── Thống kê worker ───────────────────────────────────────────────────

    def get_worker_stats(self) -> dict[str, int]:
        """Trả số lần mỗi worker đã được gọi."""
        return dict(self._worker_call_counts)

    # ── Entry point chính ─────────────────────────────────────────────────

    def run_with_files(
        self,
        image_path: Optional[str] = None,
        csv_path:   Optional[str] = None,
    ) -> dict[str, Any]:
        """
        Chạy toàn bộ pipeline với file ảnh và/hoặc CSV.

        Quy trình:
            1. Reset trace.
            2. Gửi ảnh  → OCRWorkerAgent  (nếu có image_path).
            3. Gửi CSV  → CSVWorkerAgent  (nếu có csv_path).
            4. Tổng hợp kết quả (aggregate_results).
            5. Gọi MCP tax_calculator: VAT trên doanh thu, CIT trên lợi nhuận.
            6. Trả báo cáo + trace.

        Args:
            image_path: Đường dẫn file ảnh hóa đơn (có thể None).
            csv_path:   Đường dẫn file CSV giao dịch (có thể None).

        Returns:
            dict với các khóa:
                "status"             : "success" | "error"
                "inputs"             : {"image_path": ..., "csv_path": ...}
                "financial_summary"  : dict tóm tắt tài chính
                "tax_calculations"   : {"vat": ..., "cit": ...}
                "worker_stats"       : {"OCRAgent": N, "CSVAgent": N}
                "trace"              : list[dict] — toàn bộ tin nhắn gửi/nhận

        Raises:
            ValueError: nếu không có input nào.
        """
        if not image_path and not csv_path:
            raise ValueError("Cần cung cấp ít nhất image_path hoặc csv_path.")

        self._trace = []   # reset trace mỗi lần chạy

        logger.info("=" * 60)
        logger.info("[Supervisor] ═══ BẮT ĐẦU PIPELINE ═══")
        logger.info("[Supervisor] image=%s | csv=%s", image_path, csv_path)

        responses: list[AgentMessage] = []

        # ── Bước 1 & 2: route và dispatch ──────────────────────────────
        if image_path:
            # Route bằng từ khóa, hoặc chỉ định thẳng OCRWorkerAgent
            ocr_worker = self.route("image ocr hóa đơn ảnh")
            resp_ocr = self._send_task(
                worker=ocr_worker,
                task="OCR ảnh hóa đơn để trích xuất thông tin tài chính",
                context={"image_path": image_path},
            )
            responses.append(resp_ocr)

        if csv_path:
            csv_worker = self.route("csv parser giao dịch bảng tính")
            resp_csv = self._send_task(
                worker=csv_worker,
                task="Trích xuất và phân tích dữ liệu giao dịch từ CSV",
                context={"csv_path": csv_path},
            )
            responses.append(resp_csv)

        # ── Bước 3: tổng hợp ───────────────────────────────────────────
        logger.info("[Supervisor] Tổng hợp kết quả từ %d worker(s)…", len(responses))
        financial_summary = self.aggregate_results(responses)
        logger.info(
            "[Supervisor] Doanh thu: %s | Chi phí: %s | Thu nhập chịu thuế: %s",
            f"{financial_summary['total_revenue']:,.0f}",
            f"{financial_summary['total_expenses']:,.0f}",
            f"{financial_summary['taxable_income']:,.0f}",
        )

        # ── Bước 4: gọi MCP tax tool ────────────────────────────────────
        tax_calculations: dict = {}

        if self.mcp_client:
            logger.info("[Supervisor] Gọi MCP tool: tax_calculator (VAT)…")
            tax_calculations["vat"] = self.mcp_client.use_tool(
                "tax_calculator",
                {
                    "tax_type":  "vat",
                    "amount":    financial_summary["total_revenue"],
                    "rate_type": "standard",
                },
            )

            if financial_summary["taxable_income"] > 0:
                logger.info("[Supervisor] Gọi MCP tool: tax_calculator (CIT)…")
                tax_calculations["corporate_income_tax"] = self.mcp_client.use_tool(
                    "tax_calculator",
                    {
                        "tax_type":  "cit",
                        "amount":    financial_summary["taxable_income"],
                        "rate_type": "standard",
                    },
                )
            else:
                tax_calculations["corporate_income_tax"] = {
                    "note": "Thu nhập chịu thuế ≤ 0, không tính CIT."
                }
        else:
            tax_calculations["note"] = "Không có MCPClient — bỏ qua bước tính thuế."

        logger.info("[Supervisor] ═══ PIPELINE HOÀN TẤT ═══")
        logger.info("=" * 60)

        return {
            "status":            "success",
            "inputs":            {"image_path": image_path, "csv_path": csv_path},
            "financial_summary": financial_summary,
            "tax_calculations":  tax_calculations,
            "worker_stats":      self.get_worker_stats(),
            "trace":             self._trace,
        }

    # ── Alias run() đơn giản (tương thích skeleton) ───────────────────────

    def run(self, task: str, context: Optional[dict] = None) -> dict[str, Any]:
        """
        Route một task đơn tới worker phù hợp.

        Dùng cho trường hợp chỉ có một loại input.
        Với cả ảnh lẫn CSV, dùng run_with_files() thay thế.
        """
        ctx = context or {}
        self._trace = []

        worker = self.route(task)
        response = self._send_task(worker, task, ctx)

        return {
            "result": response.context.get("result", ""),
            "worker": worker.name,
            "trace":  self._trace,
        }


# ════════════════════════════════════════════════════════════════════════════
# 6. Factory — tạo toàn bộ hệ thống trong một lần gọi
# ════════════════════════════════════════════════════════════════════════════

def build_supervisor_system() -> SupervisorAgent:
    """
    Khởi tạo và kết nối toàn bộ: workers + MCP server + supervisor.

    Returns:
        SupervisorAgent đã sẵn sàng chạy.
    """
    def call_llm(prompt: str) -> str:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
    )
        return response.choices[0].message.content

    # ── Workers ──
    ocr_worker = OCRWorkerAgent(
        name="OCRAgent",
        specialty="nhận ảnh hóa đơn và ocr để trích xuất thông tin vendor số tiền vat",
        llm_fn=call_llm,
    )
    csv_worker = CSVWorkerAgent(
        name="CSVAgent",
        specialty="nhận csv parser bảng giao dịch trích xuất dữ liệu tài chính",
        llm_fn=call_llm,
    )

    # ── MCP Server + Client ──
    mcp_server = MCPServer("tax-tools-server")
    mcp_server.register_tool("tax_calculator", run_tax_calculation)

    mcp_client = MCPClient(mcp_server)

    # ── Supervisor ──
    supervisor = SupervisorAgent(
        workers=[ocr_worker, csv_worker],
        llm_fn=call_llm,
        mcp_client=mcp_client,
    )

    return supervisor


# ===========================================================================
# 7. Demo CLI
# ===========================================================================

def _print_report(report: dict) -> None:
    """Print report to console using ASCII-safe characters."""
    wide = "=" * 60
    sep  = "-" * 60

    print("\n" + wide)
    print("  BAO CAO TONG HOP TAI CHINH & THUE")
    print(wide)

    summary = report["financial_summary"]
    print("\n[NGUON DU LIEU]")
    print("  Anh hoa don : " + str(report["inputs"]["image_path"] or "(khong co)"))
    print("  File CSV    : " + str(report["inputs"]["csv_path"]   or "(khong co)"))

    if summary.get("ocr_detail"):
        d = summary["ocr_detail"]
        print("\n[KET QUA OCR - Image Worker]")
        print("  Nha cung cap  : " + str(d["vendor"]))
        print("  So hoa don    : " + str(d["invoice_number"]))
        print("  Ngay          : " + str(d["date"]))
        print(f"  Doanh thu     : {d['subtotal']:>15,.0f} {d['currency']}")
        print(f"  VAT tren HD   : {d['vat_amount']:>15,.0f} {d['currency']}")
        print(f"  Tong HD       : {d['total']:>15,.0f} {d['currency']}")
        if d.get("items"):
            print("  Danh muc hang hoa:")
            for it in d["items"]:
                desc = it["description"].encode("ascii", errors="replace").decode()
                print(f"    - {desc:30s} {it['amount']:>12,.0f} VND")

    if summary.get("csv_detail"):
        d = summary["csv_detail"]
        print("\n[KET QUA CSV - CSV Worker]")
        print(f"  So giao dich  : {d['row_count']} dong")
        print("  Cot du lieu   : " + ", ".join(d["columns"]))
        print(f"  Tong chi phi  : {d['expense_sum']:>15,.0f} VND")

    print("\n" + sep)
    print("  TONG HOP TAI CHINH")
    print(sep)
    print(f"  Tong doanh thu     : {summary['total_revenue']:>15,.0f} VND")
    print(f"  Tong chi phi       : {summary['total_expenses']:>15,.0f} VND")
    print(f"  Thu nhap chiu thue : {summary['taxable_income']:>15,.0f} VND")

    taxes = report["tax_calculations"]
    print("\n" + sep)
    print("  KET QUA TINH THUE  (via MCP Tool: tax_calculator)")
    print(sep)
    if "vat" in taxes and "error" not in taxes["vat"]:
        v = taxes["vat"]
        print(f"  VAT ({int(v['rate']*100)}%):")
        print(f"    Co so tinh thue  : {v['subtotal']:>15,.0f} VND")
        print(f"    Tien thue VAT    : {v['tax_amount']:>15,.0f} VND")
        print(f"    Tong sau thue    : {v['total_after_tax']:>15,.0f} VND")
    if "corporate_income_tax" in taxes and isinstance(taxes["corporate_income_tax"], dict):
        c = taxes["corporate_income_tax"]
        if "note" in c:
            print("\n  CIT: " + c["note"])
        else:
            print(f"\n  Thue TNDN ({int(c['rate']*100)}%):")
            print(f"    Thu nhap chiu thue : {c['taxable_income']:>15,.0f} VND")
            print(f"    Tien thue TNDN     : {c['tax_amount']:>15,.0f} VND")
            print(f"    Thu nhap sau thue  : {c['net_income']:>15,.0f} VND")

    print("\n" + sep)
    print("  WORKER STATS  (so lan moi worker duoc goi)")
    print(sep)
    for w_name, count in report["worker_stats"].items():
        print(f"  {w_name}: {count} lan")

    print("\n" + sep)
    print("  TRACE  (luong AgentMessage giua cac agent)")
    print(sep)
    def _safe(s: str, n: int = 45) -> str:
        return s[:n].encode("ascii", errors="replace").decode()

    for i, step in enumerate(report["trace"], 1):
        ctx_keys = list(step.get("context", {}).keys())
        task_preview = _safe(step["task"])
        print(f"  [{i}] {step['sender']:15s} -> {step['receiver']:15s} | "
              f"task: {task_preview:<45s} | ctx-keys: {ctx_keys}")

    print("\n" + wide + "\n")


if __name__ == "__main__":
    try:
        supervisor = build_supervisor_system()
    except ValueError as e:
        print(e)
        raise SystemExit(1) from e

    # Demo: ten file khop MOCK_OCR_DATA / MOCK_CSV_DATA trong sub_agent
    report = supervisor.run_with_files(
        image_path="invoice_001.jpg",
        csv_path="transactions_jan.csv",
    )

    _print_report(report)
