"""
CSV Extractor Subagent
Receives a CSV file path, reads and extracts structured tabular data from it.
Uses mock data — no real filesystem access is required.
"""

import csv
import io
import logging

logger = logging.getLogger(__name__)

# Mock CSV content keyed by filename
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
    # Fallback for unrecognised filenames
    "__default__": (
        "date,description,amount,currency,category\n"
        "2024-01-01,Giao dịch mặc định 1,5000000,VND,General\n"
        "2024-01-02,Giao dịch mặc định 2,3000000,VND,General\n"
        "2024-01-03,Giao dịch mặc định 3,7500000,VND,General\n"
    ),
}


def _numeric_summary(rows: list[dict], headers: list[str]) -> dict:
    """Build min/max/sum/avg/count for every numeric column."""
    summary: dict = {}
    for col in headers:
        values: list[float] = []
        for row in rows:
            try:
                values.append(float(str(row.get(col, "")).replace(",", "")))
            except ValueError:
                pass
        if values:
            summary[col] = {
                "count": len(values),
                "sum": round(sum(values), 2),
                "min": round(min(values), 2),
                "max": round(max(values), 2),
                "avg": round(sum(values) / len(values), 2),
            }
    return summary


def extract_csv(csv_path: str) -> dict:
    """
    Read *csv_path* and return structured tabular data plus summary statistics.

    Args:
        csv_path: Path (or filename) of the CSV file.

    Returns:
        Dict with keys ``source``, ``csv_path``, and ``data``.
    """
    logger.info("[CSVExtractorAgent] Processing CSV: %s", csv_path)

    filename = csv_path.replace("\\", "/").split("/")[-1]
    raw_csv = MOCK_CSV_DATA.get(filename, MOCK_CSV_DATA["__default__"])

    reader = csv.DictReader(io.StringIO(raw_csv.strip()))
    rows = list(reader)
    headers = list(reader.fieldnames or [])
    summary = _numeric_summary(rows, headers)

    logger.info(
        "[CSVExtractorAgent] Done — %d rows, %d columns from '%s'",
        len(rows),
        len(headers),
        filename,
    )

    return {
        "source": "csv_extractor",
        "csv_path": csv_path,
        "data": {
            "headers": headers,
            "rows": rows,
            "row_count": len(rows),
            "summary": summary,
        },
    }


def get_schema() -> dict:
    """Return the tool schema for this subagent (used by the main agent)."""
    return {
        "name": "csv_extractor_agent",
        "description": (
            "Nhận đường dẫn file CSV, đọc và trích xuất dữ liệu dạng bảng, "
            "trả về danh sách hàng, tiêu đề cột và thống kê tổng hợp (tổng, min, max, trung bình)."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "csv_path": {
                    "type": "string",
                    "description": "Đường dẫn đến file CSV cần trích xuất dữ liệu",
                }
            },
            "required": ["csv_path"],
        },
    }
