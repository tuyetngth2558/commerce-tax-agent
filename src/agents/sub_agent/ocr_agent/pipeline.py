from __future__ import annotations

from pathlib import Path


from src.mcp_tools.pdf_tool import pdf_to_pil_images
from src.mcp_tools.lighton_ocr_tool import ocr_image_with_lighton
from src.agents.sub_agent.ocr_agent.extractors import extract_tax_withholding_certificate
from src.agents.sub_agent.ocr_agent.normalizers import normalize_tax_withholding_certificate
from src.agents.sub_agent.ocr_agent.validators import validate_tax_withholding_certificate


def build_ocr_json_from_pdf(pdf_path: Path) -> dict:
    pages_data = []

    page_images = pdf_to_pil_images(pdf_path, dpi=200, target_longest_edge=1540)

    for page_name, pil_img in page_images:
        text = ocr_image_with_lighton(pil_img)
        pages_data.append(
            {
                "image": page_name,
                "text": text,
            }
        )

    return {
        "source_file": str(pdf_path),
        "pages": pages_data,
    }


def run_pipeline(pdf_path: Path) -> dict:
    ocr_json = build_ocr_json_from_pdf(pdf_path)

    extracted = extract_tax_withholding_certificate(ocr_json)
    normalized = normalize_tax_withholding_certificate(extracted)
    validation = validate_tax_withholding_certificate(normalized)

    return {
        "doc_type": "tax_withholding_certificate",
        "source_file": str(pdf_path),
        "fields": normalized,
        "warnings": validation["warnings"],
        "is_valid": validation["is_valid"],
    }