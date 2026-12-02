"""Bend points for dresses and skirts (wearer's view: image right = wearer's left)."""

import numpy as np

from prep import constants as c
from prep.geometry import Pt, bbox, center_x, inset
from prep.points_top import arm_points, shoulder_corners


def dress_points(regions: np.ndarray) -> dict[str, Pt]:
    torso = regions == c.TORSO
    _, _, _, waist = bbox(torso)  # the torso ends at the waist row
    waist_xs = np.nonzero(torso[waist])[0]
    cx = center_x(torso)
    points = {
        "leftHip": inset((float(waist_xs.max()), float(waist)), cx, c.HEM_INSET),
        "rightHip": inset((float(waist_xs.min()), float(waist)), cx, c.HEM_INSET),
    }
    points.update(arm_points(regions, torso, float(waist)))
    for name, pt in shoulder_corners(torso).items():
        points.setdefault(name, pt)
    torso_h = waist - (points["leftShoulder"][1] + points["rightShoulder"][1]) / 2
    for side in ("left", "right"):
        hip = points[f"{side}Hip"]
        points[f"{side}Knee"] = (hip[0], hip[1] + torso_h)
    return points
