from __future__ import annotations

from pathlib import Path
from typing import Any

from src.agents.sub_agent.ocr_agent.pipeline import run_pipeline


class OCRAgent:
    """
    OCR worker cho LangGraph pipeline.
    Nhận image_path từ state, chạy OCR pipeline, rồi map output
    về format mà aggregate_node trong main.py đang dùng.
    """

    def run(self, state: dict[str, Any]) -> dict:
        pdf_path = state.get("image_path")
        if not pdf_path:
            return {"errors": ["Thiếu image_path cho OCR worker."]}

        pdf_path = Path(pdf_path)

        if not pdf_path.exists():
            return {"errors": [f"Không tìm thấy file: {pdf_path}"]}

        if pdf_path.suffix.lower() != ".pdf":
            return {
                "errors": [
                    f"OCR pipeline hiện chỉ hỗ trợ PDF, nhưng nhận được: {pdf_path.name}"
                ]
            }

        try:
            result = run_pipeline(pdf_path)

            fields = result.get("fields", {})
            warnings = result.get("warnings", [])

            tax_breakdown = fields.get("tax_breakdown") or {}
            total_block = tax_breakdown.get("total") or {}
            goods_block = tax_breakdown.get("goods") or {}
            services_block = tax_breakdown.get("services") or {}
            transport_block = tax_breakdown.get("transport_attached_to_goods") or {}
            other_block = tax_breakdown.get("other_business") or {}

            worker_result = {
                "source": "image_ocr",
                "data": {
                    "vendor": fields.get("withholding_org_name") or "N/A",
                    "seller_name": fields.get("seller_name") or "N/A",
                    "seller_tax_code": fields.get("seller_tax_code") or "N/A",
                    "invoice_number": fields.get("document_no") or "N/A",
                    "date": fields.get("issue_date") or "N/A",
                    "subtotal": float(total_block.get("revenue") or 0),
                    "vat_amount": float(total_block.get("vat_tax") or 0),
                    "total": float(total_block.get("revenue") or 0),
                    "currency": "VND",
                    "items": [
                        {
                            "description": "Cung cấp hàng hóa",
                            "amount": float(goods_block.get("revenue") or 0),
                        },
                        {
                            "description": "Cung cấp dịch vụ",
                            "amount": float(services_block.get("revenue") or 0),
                        },
                        {
                            "description": "Vận tải, dịch vụ gắn với hàng hóa",
                            "amount": float(transport_block.get("revenue") or 0),
                        },
                        {
                            "description": "Hoạt động kinh doanh khác",
                            "amount": float(other_block.get("revenue") or 0),
                        },
                    ],
                    "raw_fields": fields,
                    "is_valid": result.get("is_valid", False),
                },
            }

            return {
                "worker_results": [worker_result],
                "errors": warnings,
            }

        except Exception as exc:
            return {"errors": [f"OCR worker lỗi: {exc}"]}