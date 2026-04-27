import os
import requests
from dotenv import load_dotenv

load_dotenv() 

OCR_URL = "https://api.ocr.space/parse/image"


def call_ocr_space_bytes(
    filename: str,
    file_bytes: bytes,
    language: str = "eng",
    ocr_engine: int = 2,
    is_table: bool = True,
    scale: bool = True,
    timeout: int = 120,
):
    """
    Gọi OCR.Space với file dạng bytes
    """

    # 1. Lấy API key từ env
    api_key = os.getenv("OCR_API_KEY")
    if not api_key:
        raise RuntimeError("Thiếu OCR_API_KEY trong environment variables")

    # 2. Payload
    payload = {
        "apikey": api_key,
        "language": language,
        "OCREngine": str(ocr_engine),
        "isTable": str(is_table).lower(),
        "scale": str(scale).lower(),
    }

    files = {
        "file": (filename, file_bytes),
    }

    try:
        res = requests.post(
            OCR_URL,
            data=payload,
            files=files,
            timeout=timeout,
        )
    except requests.exceptions.RequestException as e:
        raise RuntimeError(f"Lỗi kết nối OCR API: {e}")

    # 3. Check HTTP
    if res.status_code != 200:
        raise RuntimeError(
            f"OCR API HTTP error: {res.status_code} - {res.text[:300]}"
        )

    # 4. Parse JSON
    try:
        data = res.json()
    except Exception:
        raise RuntimeError("Không parse được JSON từ OCR API")

    # 5. Check lỗi từ OCR.Space
    if data.get("IsErroredOnProcessing"):
        error_msg = data.get("ErrorMessage")
        raise RuntimeError(f"OCR processing error: {error_msg}")

    return data