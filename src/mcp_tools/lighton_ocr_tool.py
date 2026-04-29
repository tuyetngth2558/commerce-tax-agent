from __future__ import annotations

import torch
from PIL import Image
from transformers import LightOnOcrForConditionalGeneration, LightOnOcrProcessor


MODEL_NAME = "lightonai/LightOnOCR-2-1B"

_model = None
_processor = None
_device = None
_dtype = None


def _get_device():
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def _get_dtype(device: str):
    # model card example dùng float32 cho MPS, bfloat16 cho GPU/CUDA
    if device == "mps":
        return torch.float32
    if device == "cuda":
        return torch.bfloat16
    return torch.float32


def load_lighton_model():
    global _model, _processor, _device, _dtype

    if _model is not None and _processor is not None:
        return _model, _processor, _device, _dtype

    _device = _get_device()
    _dtype = _get_dtype(_device)

    _processor = LightOnOcrProcessor.from_pretrained(MODEL_NAME)
    _model = LightOnOcrForConditionalGeneration.from_pretrained(
        MODEL_NAME,
        torch_dtype=_dtype,
    ).to(_device)

    _model.eval()
    return _model, _processor, _device, _dtype


def ocr_image_with_lighton(image: Image.Image, max_new_tokens: int = 2048) -> str:
    """
    OCR 1 ảnh PIL bằng LightOnOCR-2-1B
    """
    model, processor, device, dtype = load_lighton_model()

    conversation = [
        {
            "role": "user",
            "content": [
                {"type": "image", "image": image}
            ],
        }
    ]

    inputs = processor.apply_chat_template(
        conversation,
        add_generation_prompt=True,
        tokenize=True,
        return_dict=True,
        return_tensors="pt",
    )

    moved_inputs = {}
    for k, v in inputs.items():
        if hasattr(v, "is_floating_point") and v.is_floating_point():
            moved_inputs[k] = v.to(device=device, dtype=dtype)
        else:
            moved_inputs[k] = v.to(device)

    with torch.no_grad():
        output_ids = model.generate(
            **moved_inputs,
            max_new_tokens=max_new_tokens,
        )

    prompt_len = moved_inputs["input_ids"].shape[1]
    generated_ids = output_ids[0, prompt_len:]
    text = processor.decode(generated_ids, skip_special_tokens=True)

    return text.strip()