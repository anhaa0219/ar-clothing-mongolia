"""Synthetic pants and dress masks, 1200 rows x 800 columns."""

import numpy as np

H, W = 1200, 800
DRESS_LABEL = 13  # any non-sleeve fashion label


def _pants_mask(leg_len: int) -> np.ndarray:
    m = np.zeros((H, W), dtype=bool)
    m[100:250, 200:600] = True  # waist block x 200-599, y 100-249
    m[250 : 250 + leg_len, 410:600] = True  # wearer's left leg (image right)
    m[250 : 250 + leg_len, 200:390] = True
    return m


def pants(leg_len: int) -> np.ndarray:
    m = _pants_mask(leg_len)
    regions = np.zeros((H, W), dtype=np.uint8)
    xs = np.arange(W)[None, :].repeat(H, axis=0)
    regions[m & (xs >= 400)] = 4
    regions[m & (xs < 400)] = 5
    return regions


def pants_alpha_labels(leg_len: int) -> tuple[np.ndarray, np.ndarray]:
    m = _pants_mask(leg_len)
    return m, np.where(m, 7, 0).astype(np.int64)


def _dress_mask() -> np.ndarray:
    m = np.zeros((H, W), dtype=bool)
    m[100:421, 380:620] = True  # bodice x 380-619, y 100-420
    for row in range(421, 1001):  # skirt widens from 240 to 640 px, centred at 499.5
        half = (240 + (row - 420) * 400 / 580) / 2
        m[row, round(499.5 - half) : round(499.5 + half) + 1] = True
    return m


def dress() -> np.ndarray:
    m = _dress_mask()
    regions = np.zeros((H, W), dtype=np.uint8)
    regions[:421][m[:421]] = 1
    regions[421:][m[421:]] = 6
    return regions


def dress_alpha_labels() -> tuple[np.ndarray, np.ndarray]:
    m = _dress_mask()
    return m, np.where(m, DRESS_LABEL, 0).astype(np.int64)


def boot_alpha_labels() -> tuple[np.ndarray, np.ndarray]:
    """One boot, 800 rows x 1000 columns: shaft, foot, and a 5 x 5 noise blob."""
    m = np.zeros((800, 1000), dtype=bool)
    m[100:500, 400:520] = True  # shaft x 400-519, y 100-499
    m[500:600, 400:800] = True  # foot x 400-799, y 500-599
    m[50:55, 900:905] = True  # noise
    return m, np.where(m, 11, 0).astype(np.int64)
