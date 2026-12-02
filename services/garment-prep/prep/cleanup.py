"""Drops what the background remover kept but isn't the garment: hangers, props, a second shoe."""

import numpy as np
from scipy import ndimage

EVERYTHING_ELSE = 0  # segformer-b2-fashion label for non-clothing
MIN_KEPT_FRACTION = 0.5  # never cut away most of the cut-out because of bad labels


def _largest_piece(mask: np.ndarray) -> np.ndarray:
    pieces, count = ndimage.label(mask)
    if count == 0:
        return mask
    sizes = ndimage.sum(mask, pieces, index=range(1, count + 1))
    return pieces == int(np.argmax(sizes)) + 1


def keep_garment(alpha: np.ndarray, labels: np.ndarray) -> np.ndarray:
    """The largest connected piece labelled as clothing, with its holes filled."""
    clothing = _largest_piece(alpha & (labels != EVERYTHING_ELSE))
    kept = ndimage.binary_fill_holes(clothing) & alpha
    if kept.sum() < MIN_KEPT_FRACTION * alpha.sum():
        return _largest_piece(alpha)
    return kept
