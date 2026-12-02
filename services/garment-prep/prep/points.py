"""Bend points per garment category."""

from collections.abc import Callable

import numpy as np

from prep.points_bottom import bottom_points
from prep.points_dress import dress_points
from prep.points_shoes import shoe_points
from prep.points_top import top_points

POINT_FUNCTIONS: dict[str, Callable[[np.ndarray], dict]] = {
    "top": top_points,
    "bottom": bottom_points,
    "dress": dress_points,
    "shoes": shoe_points,
}

SUPPORTED = frozenset(POINT_FUNCTIONS)


def compute_points(regions: np.ndarray, category: str) -> dict:
    if category not in POINT_FUNCTIONS:
        raise ValueError("unsupported category")
    return POINT_FUNCTIONS[category](regions)
