"""Bend points for one shoe or boot, named as the wearer's left foot (the right foot is mirrored)."""

import numpy as np

from prep import constants as c
from prep.geometry import Pt, bbox, centroid

ANKLE_BAND = 0.1  # top 10% of the shoe: the ankle opening


def shoe_points(regions: np.ndarray) -> dict[str, Pt]:
    shoe = regions == c.SHOE
    _, y0, _, y1 = bbox(shoe)
    rows = max(1, round(ANKLE_BAND * (y1 - y0 + 1)))
    top = shoe.copy()
    top[y0 + rows :] = False
    ankle = centroid(top)

    sole_rows = max(1, round(c.BAND * (y1 - y0 + 1)))  # heel and toe sit on the sole line
    sole = shoe.copy()
    sole[: y1 - sole_rows + 1] = False
    ys, xs = np.nonzero(sole)
    sole_y = float(ys.mean())
    ends = [(float(xs.min()), sole_y), (float(xs.max()), sole_y)]
    toe, heel = sorted(ends, key=lambda end: abs(end[0] - ankle[0]), reverse=True)
    return {"leftAnkle": ankle, "leftHeel": heel, "leftToe": toe}
