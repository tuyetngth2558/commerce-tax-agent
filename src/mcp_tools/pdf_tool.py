from __future__ import annotations

import fitz
from PIL import Image


def _resize_longest_edge(img: Image.Image, target_longest_edge: int = 1540) -> Image.Image:
    w, h = img.size
    longest = max(w, h)

    if longest <= target_longest_edge:
        return img

    scale = target_longest_edge / float(longest)
    new_w = int(w * scale)
    new_h = int(h * scale)
    return img.resize((new_w, new_h))


def pdf_to_pil_images(pdf_path, dpi: int = 200, target_longest_edge: int = 1540):
    """
    Convert PDF -> list[(page_name, PIL.Image)]
    """
    doc = fitz.open(pdf_path)
    results = []

    for i, page in enumerate(doc, start=1):
        pix = page.get_pixmap(dpi=dpi)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        img = _resize_longest_edge(img, target_longest_edge=target_longest_edge)
        results.append((f"page_{i}.png", img))

    return results