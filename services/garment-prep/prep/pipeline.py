"""Photo in, garment cut-out + part regions + bend points out."""

import numpy as np
from PIL import Image

from prep import models
from prep.cleanup import keep_garment
from prep.encode import decode_image, png_base64, regions_png
from prep.geometry import bbox
from prep.points import compute_points
from prep.regions import build_regions

MIN_GARMENT_FRACTION = 0.02
CROP_PAD = 16


class PrepError(Exception):
    """The photo has no usable garment."""


def _crop_box(alpha: np.ndarray) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = bbox(alpha)
    h, w = alpha.shape
    return max(0, x0 - CROP_PAD), max(0, y0 - CROP_PAD), min(w, x1 + 1 + CROP_PAD), min(h, y1 + 1 + CROP_PAD)


def run_prep(image_bytes: bytes, category: str, cutout_fn=models.cutout, segment_fn=models.segment) -> dict:
    img = decode_image(image_bytes)
    rgba = cutout_fn(img).convert("RGBA")
    alpha = np.array(rgba.getchannel("A")) > 127
    if alpha.mean() < MIN_GARMENT_FRACTION:
        raise PrepError("No garment found")

    left, top, right, bottom = _crop_box(alpha)
    garment = rgba.crop((left, top, right, bottom))
    alpha = alpha[top:bottom, left:right]

    on_white = Image.new("RGB", garment.size, (255, 255, 255))
    on_white.paste(garment, mask=garment.getchannel("A"))
    labels = segment_fn(on_white)
    if labels.shape != alpha.shape:
        raise PrepError("Segmentation size mismatch")

    # Remove hangers, props and a second shoe, then crop again to what's left.
    alpha = keep_garment(alpha, labels)
    rgba_array = np.array(garment)
    rgba_array[..., 3] = np.where(alpha, rgba_array[..., 3], 0)
    left, top, right, bottom = _crop_box(alpha)
    garment = Image.fromarray(rgba_array, "RGBA").crop((left, top, right, bottom))
    alpha, labels = alpha[top:bottom, left:right], labels[top:bottom, left:right]

    regions = build_regions(alpha, labels, category)
    points = compute_points(regions, category)
    return {
        "garmentPng": png_base64(garment),
        "partsPng": png_base64(regions_png(regions)),
        "width": garment.width,
        "height": garment.height,
        "points": {name: [round(x, 1), round(y, 1)] for name, (x, y) in points.items()},
    }
