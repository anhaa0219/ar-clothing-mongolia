"""The two AI models. Heavy imports stay inside functions so tests never load them."""

from functools import lru_cache

import numpy as np
from PIL import Image

SEGFORMER_ID = "sayeed99/segformer-b2-fashion"


@lru_cache(maxsize=1)
def _rembg_session():
    from rembg import new_session

    return new_session("u2net")


@lru_cache(maxsize=1)
def _segformer():
    from transformers import AutoImageProcessor, AutoModelForSemanticSegmentation

    processor = AutoImageProcessor.from_pretrained(SEGFORMER_ID)
    model = AutoModelForSemanticSegmentation.from_pretrained(SEGFORMER_ID)
    model.eval()
    return processor, model


def cutout(img: Image.Image) -> Image.Image:
    """Removes the background. Returns RGBA."""
    from rembg import remove

    return remove(img, session=_rembg_session()).convert("RGBA")


def segment(rgb: Image.Image) -> np.ndarray:
    """Fashion part label per pixel, at the image size."""
    import torch

    processor, model = _segformer()
    inputs = processor(images=rgb, return_tensors="pt")
    with torch.no_grad():
        logits = model(**inputs).logits
    upsampled = torch.nn.functional.interpolate(
        logits, size=(rgb.height, rgb.width), mode="bilinear", align_corners=False
    )
    return upsampled.argmax(dim=1)[0].cpu().numpy().astype(np.int64)
