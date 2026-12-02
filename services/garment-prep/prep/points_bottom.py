"""Bend points for pants and shorts (wearer's view: image right = wearer's left)."""

import numpy as np

from prep import constants as c
from prep.geometry import Pt, band_extremes, bbox, center_x, centroid, inset


def _leg_hem(leg: np.ndarray) -> Pt:
    """Centroid of the leg's pixels in the bottom band of its bbox."""
    _, y0, _, y1 = bbox(leg)
    rows = max(1, round(c.BAND * (y1 - y0 + 1)))
    band = leg.copy()
    band[: y1 - rows + 1] = False
    return centroid(band)


def bottom_points(regions: np.ndarray) -> dict[str, Pt]:
    garment = regions != c.NONE
    image_left, image_right = band_extremes(garment, from_top=True, frac=c.BAND)
    cx = center_x(garment)
    waist_width = image_right[0] - image_left[0]
    points = {"leftHip": inset(image_right, cx, c.HEM_INSET), "rightHip": inset(image_left, cx, c.HEM_INSET)}
    for side, region in (("left", c.LEFT_LEG), ("right", c.RIGHT_LEG)):
        leg = regions == region
        if not leg.any():
            raise ValueError(f"no {side} leg found")
        hip = points[f"{side}Hip"]
        hem = _leg_hem(leg)
        length = float(np.hypot(hem[0] - hip[0], hem[1] - hip[1]))
        ux, uy = ((hem[0] - hip[0]) / length, (hem[1] - hip[1]) / length) if length > 0 else (0.0, 1.0)
        # Shorts end above the ankle: extend to a full leg (about 2.2 x waist width).
        reach = max(length, c.LEG_TO_WAIST * waist_width)
        ankle = (hip[0] + ux * reach, hip[1] + uy * reach)
        points[f"{side}Ankle"] = ankle
        points[f"{side}Knee"] = ((hip[0] + ankle[0]) / 2, (hip[1] + ankle[1]) / 2)
    return points
