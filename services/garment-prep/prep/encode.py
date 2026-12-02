"""Image decoding and PNG encoding."""

from base64 import b64encode
from io import BytesIO

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from prep.constants import REGION_PNG_STEP

MAX_SIDE = 1024


class UnreadableImage(Exception):
    pass


def decode_image(data: bytes) -> Image.Image:
    """Opens a photo, applies EXIF rotation, converts to RGB and fits it in MAX_SIDE."""
    try:
        img = Image.open(BytesIO(data))
        img.load()
    except (UnidentifiedImageError, OSError) as err:
        raise UnreadableImage("Unreadable image") from err
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    return img


def png_base64(img: Image.Image) -> str:
    buf = BytesIO()
    img.save(buf, "PNG")
    return b64encode(buf.getvalue()).decode("ascii")


def regions_png(regions: np.ndarray) -> Image.Image:
    return Image.fromarray((regions.astype(np.uint16) * REGION_PNG_STEP).astype(np.uint8), mode="L")
