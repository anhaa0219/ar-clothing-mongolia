"""Synthetic garment masks for geometry tests (arrays are [row (y), column (x)])."""

import numpy as np

H, W = 1000, 2000
TORSO_X0, TORSO_X1, TORSO_Y0, TORSO_Y1 = 700, 1099, 200, 699
SLEEVE_Y0, SLEEVE_Y1 = 200, 319
SHIRT_LABEL = 4  # any non-sleeve fashion label
SLEEVE_LABEL = 32


def _shirt_masks(sleeve_len: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    torso = np.zeros((H, W), dtype=bool)
    left = np.zeros((H, W), dtype=bool)
    right = np.zeros((H, W), dtype=bool)
    torso[TORSO_Y0 : TORSO_Y1 + 1, TORSO_X0 : TORSO_X1 + 1] = True
    if sleeve_len > 0:
        # Wearer's left sleeve is on the image right.
        left[SLEEVE_Y0 : SLEEVE_Y1 + 1, TORSO_X1 + 1 : TORSO_X1 + 1 + sleeve_len] = True
        right[SLEEVE_Y0 : SLEEVE_Y1 + 1, TORSO_X0 - sleeve_len : TORSO_X0] = True
    return torso, left, right


def shirt(sleeve_len: int) -> np.ndarray:
    torso, left, right = _shirt_masks(sleeve_len)
    regions = np.zeros((H, W), dtype=np.uint8)
    regions[torso] = 1
    regions[left] = 2
    regions[right] = 3
    return regions


def shirt_alpha_labels(sleeve_len: int) -> tuple[np.ndarray, np.ndarray]:
    torso, left, right = _shirt_masks(sleeve_len)
    labels = np.zeros((H, W), dtype=np.int64)
    labels[torso] = SHIRT_LABEL
    labels[left | right] = SLEEVE_LABEL
    return torso | left | right, labels


def sleeveless() -> np.ndarray:
    return shirt(0)


def slanted_shirt() -> np.ndarray:
    """Sleeves slope down at 1:2 like a flat-lay T-shirt: vertical seam, 200 px long, cuff 120 px tall."""
    regions = shirt(0)
    for x in range(TORSO_X1 + 1, TORSO_X1 + 201):
        drop = (x - TORSO_X1 - 1) // 2
        regions[SLEEVE_Y0 + drop : SLEEVE_Y1 + 1 + drop, x] = 2
        mirror_x = TORSO_X0 - (x - TORSO_X1)
        regions[SLEEVE_Y0 + drop : SLEEVE_Y1 + 1 + drop, mirror_x] = 3
    return regions


def capped_shirt() -> np.ndarray:
    """Slanted sleeves plus a shoulder cap above each seam end, like a fitted flat-lay T-shirt."""
    regions = slanted_shirt()
    regions[140:TORSO_Y0, TORSO_X0 : TORSO_X1 + 1] = 1
    regions[140:SLEEVE_Y0, TORSO_X1 + 1 : TORSO_X1 + 36] = 2
    regions[140:SLEEVE_Y0, TORSO_X0 - 35 : TORSO_X0] = 3
    return regions
