"""Fake models and test images, so pipeline tests never download weights."""

from io import BytesIO

import numpy as np
from PIL import Image

from tests.shapes import shirt_alpha_labels

PAD = 16


def jpeg_bytes(w: int, h: int, exif_orientation: int | None = None) -> bytes:
    img = Image.new("RGB", (w, h), (200, 60, 60))
    buf = BytesIO()
    if exif_orientation is None:
        img.save(buf, "JPEG")
    else:
        exif = Image.Exif()
        exif[0x0112] = exif_orientation
        img.save(buf, "JPEG", exif=exif)
    return buf.getvalue()


def _resize(mask: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    return np.array(Image.fromarray(mask.astype(np.uint8)).resize(size, Image.NEAREST))


def fake_cutout(img: Image.Image) -> Image.Image:
    """The synthetic shirt (300 px sleeves), scaled to the image."""
    alpha, _ = shirt_alpha_labels(300)
    rgba = img.convert("RGBA")
    rgba.putalpha(Image.fromarray(_resize(alpha, img.size) * 255))
    return rgba


def full_cutout(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    rgba.putalpha(255)
    return rgba


def empty_cutout(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    rgba.putalpha(0)
    return rgba


def fake_segment(rgb: Image.Image) -> np.ndarray:
    """Shirt labels cropped to the garment and scaled into the crop (inside its padding)."""
    alpha, labels = shirt_alpha_labels(300)
    ys, xs = np.nonzero(alpha)
    garment = labels[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    w, h = rgb.size
    if w <= 2 * PAD or h <= 2 * PAD:
        return _resize(garment, (w, h)).astype(np.int64)
    out = np.zeros((h, w), dtype=np.int64)
    out[PAD : h - PAD, PAD : w - PAD] = _resize(garment, (w - 2 * PAD, h - 2 * PAD))
    return out
