from extractors import extract_tax_withholding_certificate
from normalizers import normalize_tax_withholding_certificate
from validators import validate_tax_withholding_certificate


class OCRAgent:
    def run(self, ocr_json: dict):
        """
        ocr_json có dạng:
        {
            "source_file": "...",
            "pages": [
                {"image": "...", "text": "..."},
                {"image": "...", "text": "..."}
            ]
        }
        """

        doc_type = self._detect_doc_type_from_ocr_json(ocr_json)

        if doc_type == "tax_withholding_certificate":
            extracted = extract_tax_withholding_certificate(ocr_json)
            normalized = normalize_tax_withholding_certificate(extracted)
            validation = validate_tax_withholding_certificate(normalized)
        else:
            normalized = {"source_file": ocr_json.get("source_file")}
            validation = {
                "is_valid": False,
                "warnings": ["unknown doc type"]
            }

        return {
            "doc_type": doc_type,
            "fields": normalized,
            "warnings": validation["warnings"],
            "is_valid": validation["is_valid"],
        }

    def _detect_doc_type_from_ocr_json(self, ocr_json: dict) -> str:
        pages = ocr_json.get("pages", [])
        full_text = "\n".join([(p.get("text", "") or "") for p in pages]).lower()

        if "chứng từ khấu trừ thuế" in full_text and "thương mại điện tử" in full_text:
            return "tax_withholding_certificate"

        if "hóa đơn" in full_text or "invoice" in full_text:
            return "invoice"

        return "unknown"