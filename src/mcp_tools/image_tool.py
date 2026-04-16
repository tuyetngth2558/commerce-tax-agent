from PIL import Image
from io import BytesIO


def preprocess_pil_image(img: Image.Image):
    img = img.convert("RGB")
    img.thumbnail((1200, 1200))

    buf = BytesIO()
    img.save(buf, format="JPEG", quality=85)

    return buf.getvalue()