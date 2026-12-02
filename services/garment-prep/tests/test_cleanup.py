"""Hangers, props and the second shoe of a pair must not end up in the garment image."""

from base64 import b64decode
from io import BytesIO

import numpy as np
from PIL import Image, ImageDraw

from prep.pipeline import CROP_PAD, run_prep

RED, GREEN = (220, 30, 30), (30, 200, 30)


def png_bytes(draw_fn) -> bytes:
    img = Image.new("RGB", (400, 400), (255, 255, 255))
    draw_fn(ImageDraw.Draw(img))
    buf = BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


def cutout_non_white(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    rgba.putalpha(Image.fromarray(((np.array(img).min(axis=2) < 240) * 255).astype(np.uint8)))
    return rgba


def label_red_as(label: int):
    def segment(rgb: Image.Image) -> np.ndarray:
        a = np.array(rgb).astype(int)
        return np.where((a[..., 0] > 150) & (a[..., 1] < 100), label, 0)
    return segment


def alpha_of(out) -> np.ndarray:
    return np.array(Image.open(BytesIO(b64decode(out["garmentPng"]))).getchannel("A"))


def test_hanger_is_removed():
    def shirt_on_hanger(d):
        d.rectangle((100, 150, 299, 349), fill=RED)  # shirt
        d.rectangle((190, 100, 209, 149), fill=GREEN)  # hanger hook, touching the shirt
    out = run_prep(png_bytes(shirt_on_hanger), "top", cutout_fn=cutout_non_white, segment_fn=label_red_as(4))
    assert out["height"] == 200 + 2 * CROP_PAD
    assert alpha_of(out)[:CROP_PAD].max() == 0


def test_second_shoe_is_removed():
    def pair(d):
        d.rectangle((50, 100, 249, 299), fill=RED)
        d.rectangle((300, 100, 379, 179), fill=RED)
    out = run_prep(png_bytes(pair), "shoes", cutout_fn=cutout_non_white, segment_fn=label_red_as(24))
    assert out["width"] == 200 + 2 * CROP_PAD


def test_unhelpful_labels_keep_the_cutout():  # guard: never cut away most of the garment
    def shirt(d):
        d.rectangle((100, 150, 299, 349), fill=RED)
    out = run_prep(png_bytes(shirt), "top", cutout_fn=cutout_non_white, segment_fn=label_red_as(0))
    assert out["height"] == 200 + 2 * CROP_PAD
