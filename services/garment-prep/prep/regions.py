"""Turns a cut-out mask plus fashion labels into region ids (see constants)."""

import numpy as np
from scipy import ndimage

from prep import constants as c
from prep.geometry import center_x, waist_row


def split_sleeves(garment: np.ndarray, labels: np.ndarray, max_row: int | None = None) -> np.ndarray:
    """Region map with torso, leftSleeve and rightSleeve. Sleeves above `max_row` only, if given."""
    regions = np.zeros(garment.shape, dtype=np.uint8)
    regions[garment] = c.TORSO
    sleeve = garment & (labels == c.FASHION_SLEEVE)
    if max_row is not None:
        sleeve[max_row + 1 :] = False
    components, count = ndimage.label(sleeve)
    min_size = c.MIN_SLEEVE_FRACTION * garment.sum()
    cx = center_x(garment)
    for i in range(1, count + 1):
        blob = components == i
        if blob.sum() < min_size:
            continue
        blob_x = np.nonzero(blob)[1].mean()
        # The wearer's left sleeve is on the image right.
        regions[blob] = c.LEFT_SLEEVE if blob_x > cx else c.RIGHT_SLEEVE
    return regions


def split_legs(garment: np.ndarray) -> np.ndarray:
    """Pixels right of centre (image) are the wearer's left leg."""
    regions = np.zeros(garment.shape, dtype=np.uint8)
    is_image_right = np.arange(garment.shape[1])[None, :] >= center_x(garment)
    regions[garment & is_image_right] = c.LEFT_LEG
    regions[garment & ~is_image_right] = c.RIGHT_LEG
    return regions


def split_dress(garment: np.ndarray, labels: np.ndarray) -> np.ndarray:
    """Sleeves above the waist as for tops; the rest is torso above the waist row, skirt below."""
    waist = waist_row(garment)
    regions = split_sleeves(garment, labels, max_row=waist)
    below_waist = np.zeros(garment.shape, dtype=bool)
    below_waist[waist + 1 :] = True
    regions[below_waist & (regions == c.TORSO)] = c.SKIRT
    return regions


def largest_blob(garment: np.ndarray) -> np.ndarray:
    """Only the largest connected part is the shoe; a second shoe of a pair or noise is dropped."""
    regions = np.zeros(garment.shape, dtype=np.uint8)
    components, count = ndimage.label(garment)
    if count == 0:
        return regions
    sizes = ndimage.sum(garment, components, index=range(1, count + 1))
    regions[components == int(np.argmax(sizes)) + 1] = c.SHOE
    return regions


def build_regions(alpha: np.ndarray, labels: np.ndarray, category: str) -> np.ndarray:
    garment = alpha.astype(bool)
    if category == "top":
        return split_sleeves(garment, labels)
    if category == "bottom":
        return split_legs(garment)
    if category == "dress":
        return split_dress(garment, labels)
    if category == "shoes":
        return largest_blob(garment)
    raise ValueError("unsupported category")
