"""Bend points for tops, from the wearer's point of view (image right = wearer's left)."""

import numpy as np

from prep import constants as c
from prep.geometry import Pt, axis_from, band_extremes, center_x, contact_centroid, inset, seam_point

Points = dict[str, Pt]


def hem_corners(torso: np.ndarray) -> Points:
    image_left, image_right = band_extremes(torso, from_top=False, frac=c.BAND)
    cx = center_x(torso)
    return {"leftHip": inset(image_right, cx, c.HEM_INSET), "rightHip": inset(image_left, cx, c.HEM_INSET)}


def shoulder_corners(torso: np.ndarray) -> Points:
    image_left, image_right = band_extremes(torso, from_top=True, frac=c.TOP_BAND)
    return {"leftShoulder": image_right, "rightShoulder": image_left}


def arm_points(regions: np.ndarray, torso: np.ndarray, hip_y: float) -> Points:
    """Shoulder, elbow and wrist for each sleeve that touches the torso."""
    found: dict[str, tuple[Pt, Pt, float, Pt]] = {}  # side -> (arm origin, direction, length, shoulder)
    for side, region in (("left", c.LEFT_SLEEVE), ("right", c.RIGHT_SLEEVE)):
        sleeve = regions == region
        if not sleeve.any():
            continue
        origin = contact_centroid(torso, sleeve)  # middle of the armhole seam
        if origin is None:
            continue
        # Aim through the sleeve's centroid: a flat-lay sleeve's farthest pixel is a cuff corner.
        axis = axis_from(origin, sleeve)
        if axis is None or axis[1] < 1:
            continue
        shoulder = seam_point(torso, sleeve, c.SEAM_SHOULDER) or origin
        found[side] = (origin, axis[0], axis[1], shoulder)
    if not found:
        return {}
    torso_h = hip_y - float(np.mean([origin[1] for origin, _, _, _ in found.values()]))
    out: Points = {}
    for side, (origin, (ux, uy), length, shoulder) in found.items():
        # The arm runs along the sleeve's centre line from the middle of the seam.
        reach = max(length, c.ARM_TO_TORSO * torso_h)
        wrist = (origin[0] + ux * reach, origin[1] + uy * reach)
        out[f"{side}Shoulder"] = shoulder
        out[f"{side}Elbow"] = ((origin[0] + wrist[0]) / 2, (origin[1] + wrist[1]) / 2)
        out[f"{side}Wrist"] = wrist
    return out


def top_points(regions: np.ndarray) -> Points:
    torso = regions == c.TORSO
    points = hem_corners(torso)
    hip_y = (points["leftHip"][1] + points["rightHip"][1]) / 2
    points.update(arm_points(regions, torso, hip_y))
    # A side without a usable sleeve takes its shoulder from the top corners.
    for name, pt in shoulder_corners(torso).items():
        points.setdefault(name, pt)
    return points
