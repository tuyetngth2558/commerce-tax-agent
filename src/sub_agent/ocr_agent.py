"""
Image OCR Subagent
Receives an image path, performs OCR, and returns structured invoice/receipt data.
Uses mock data — no real OCR engine is required.
"""

import logging
import time

logger = logging.getLogger(__name__)

# Mock OCR results keyed by filename — simulates real OCR engine output
MOCK_OCR_DATA: dict = {
    "invoice_001.jpg": {
        "vendor": "Công ty TNHH ABC",
        "invoice_number": "INV-2024-0001",
        "date": "2024-01-15",
        "items": [
            {"description": "Laptop Dell XPS 15", "quantity": 2, "unit_price": 35_000_000, "amount": 70_000_000},
            {"description": 'Màn hình Samsung 27"', "quantity": 3, "unit_price": 8_500_000, "amount": 25_500_000},
        ],
        "subtotal": 95_500_000,
        "vat_rate": 0.10,
        "vat_amount": 9_550_000,
        "total": 105_050_000,
        "currency": "VND",
    },
    "receipt_002.png": {
        "vendor": "Siêu thị XYZ",
        "invoice_number": "RCP-2024-0042",
        "date": "2024-01-20",
        "items": [
            {"description": "Văn phòng phẩm tổng hợp", "quantity": 1, "unit_price": 1_200_000, "amount": 1_200_000},
            {"description": "Mực máy in HP", "quantity": 5, "unit_price": 450_000, "amount": 2_250_000},
        ],
        "subtotal": 3_450_000,
        "vat_rate": 0.10,
        "vat_amount": 345_000,
        "total": 3_795_000,
        "currency": "VND",
    },
    # Fallback used for any unrecognised filename
    "__default__": {
        "vendor": "Nhà cung cấp mặc định",
        "invoice_number": "INV-MOCK-001",
        "date": "2024-01-01",
        "items": [
            {"description": "Sản phẩm A", "quantity": 10, "unit_price": 500_000, "amount": 5_000_000},
            {"description": "Sản phẩm B", "quantity": 5,  "unit_price": 1_000_000, "amount": 5_000_000},
        ],
        "subtotal": 10_000_000,
        "vat_rate": 0.10,
        "vat_amount": 1_000_000,
        "total": 11_000_000,
        "currency": "VND",
    },
}


def run_ocr(image_path: str) -> dict:
    """
    Perform OCR on *image_path* and return extracted invoice data.

    Args:
        image_path: Path (or filename) of the image file.

    Returns:
        Dict with keys ``source``, ``image_path``, and ``data``.
    """
    logger.info("[ImageOCRAgent] Processing image: %s", image_path)

    # Simulate processing latency
    time.sleep(0.1)

    filename = image_path.replace("\\", "/").split("/")[-1]
    ocr_data = MOCK_OCR_DATA.get(filename, MOCK_OCR_DATA["__default__"])

    logger.info(
        "[ImageOCRAgent] Done — vendor: %s, total: %s %s",
        ocr_data["vendor"],
        f"{ocr_data['total']:,}",
        ocr_data["currency"],
    )

    return {
        "source": "image_ocr",
        "image_path": image_path,
        "data": ocr_data,
    }


class OCRAgent:
    """
    OCR Sub-agent: Trích xuất dữ liệu hóa đơn từ ảnh.

    Tuân theo MiAI pattern — class với method run(state) -> dict.
    Dùng mock OCR data; thay run_ocr() bằng engine thật khi cần.
    """

    def run(self, state) -> dict:
        """LangGraph node — nhận state, trả dict update."""
        image_path = state.get("image_path") or ""
        print(f"\n[AUTO][OCR Agent] Đọc ảnh hóa đơn: {image_path}...")

        if not image_path:
            print("[WARN] [OCR Agent] Thiếu image_path.")
            return {"errors": ["OCRAgent: thiếu image_path."]}

        result = run_ocr(image_path)
        vendor = result.get("data", {}).get("vendor", "N/A")
        print(f"[OK][OCR Agent] Hoàn thành — vendor: {vendor}")
        return {"worker_results": [result]}


def get_schema() -> dict:
    """Return the tool schema for this subagent (used by the main agent)."""
    return {
        "name": "image_ocr_agent",
        "description": (
            "Nhận đường dẫn ảnh hóa đơn/biên lai, thực hiện OCR và trích xuất "
            "thông tin: nhà cung cấp, số hóa đơn, danh sách hàng hóa, VAT và tổng tiền."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "image_path": {
                    "type": "string",
                    "description": "Đường dẫn đến file ảnh cần OCR (jpg, png, …)",
                }
            },
            "required": ["image_path"],
        },
    }
