import fitz  # PyMuPDF
from src.mcp_tools.image_tool import preprocess_pil_image
from PIL import Image
from io import BytesIO


def pdf_to_images(pdf_path):
    """
    Convert PDF -> list[(filename, image_bytes)]
    """
    doc = fitz.open(pdf_path)
    results = []

    for i, page in enumerate(doc, start=1):
        # render page to pixmap (ảnh)
        pix = page.get_pixmap(dpi=150)

        # convert sang PIL Image
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

        # preprocess (resize, compress)
        img_bytes = preprocess_pil_image(img)

        results.append((f"page_{i}.jpg", img_bytes))

    return results