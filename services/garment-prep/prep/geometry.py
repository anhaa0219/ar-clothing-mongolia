"""Pure mask geometry. Masks are bool arrays indexed [y, x]; points are (x, y)."""

import numpy as np

Pt = tuple[float, float]


def bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    """Returns (x0, y0, x1, y1), inclusive."""
    ys, xs = np.nonzero(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def center_x(mask: np.ndarray) -> float:
    x0, _, x1, _ = bbox(mask)
    return (x0 + x1) / 2


def band_extremes(mask: np.ndarray, from_top: bool, frac: float) -> tuple[Pt, Pt]:
    """(image-left-most, image-right-most) pixel of the top or bottom band, at the band's mean y."""
    _, y0, _, y1 = bbox(mask)
    rows = max(1, round(frac * (y1 - y0 + 1)))
    lo, hi = (y0, y0 + rows - 1) if from_top else (y1 - rows + 1, y1)
    band = np.zeros_like(mask)
    band[lo : hi + 1] = mask[lo : hi + 1]
    ys, xs = np.nonzero(band)
    mean_y = float(ys.mean())
    return (float(xs.min()), mean_y), (float(xs.max()), mean_y)


def _neighbours(mask: np.ndarray) -> np.ndarray:
    """Pixels 4-adjacent to any pixel of `mask`."""
    out = np.zeros_like(mask)
    out[1:, :] |= mask[:-1, :]
    out[:-1, :] |= mask[1:, :]
    out[:, 1:] |= mask[:, :-1]
    out[:, :-1] |= mask[:, 1:]
    return out


def contact_centroid(a: np.ndarray, b: np.ndarray) -> Pt | None:
    """Mean of the `a` pixels that touch `b`, or None when they don't touch."""
    ys, xs = np.nonzero(a & _neighbours(b))
    if len(xs) == 0:
        return None
    return float(xs.mean()), float(ys.mean())


def seam_point(a: np.ndarray, b: np.ndarray, frac: float) -> Pt | None:
    """Point on the seam where `a` touches `b`, `frac` of the way from its top to its bottom."""
    ys, xs = np.nonzero(a & _neighbours(b))
    if len(xs) == 0:
        return None
    top, bottom = ys.min(), ys.max()
    near = np.abs(ys - (top + frac * (bottom - top))) <= max(2.0, 0.05 * (bottom - top))
    return float(xs[near].mean()), float(ys[near].mean())


def far_point(mask: np.ndarray, origin: Pt, frac: float = 0.98) -> Pt:
    """Mean of the mask pixels at least `frac` x the maximum distance from `origin`."""
    ys, xs = np.nonzero(mask)
    d = np.hypot(xs - origin[0], ys - origin[1])
    far = d >= frac * d.max()
    return float(xs[far].mean()), float(ys[far].mean())


def inset(pt: Pt, cx: float, k: float) -> Pt:
    """Moves x toward `cx` by fraction `k`."""
    return pt[0] + (cx - pt[0]) * k, pt[1]


def waist_row(mask: np.ndarray, lo: float = 0.2, hi: float = 0.6) -> int:
    """Narrowest row between `lo` and `hi` of the bbox height. Ties go to the lowest row."""
    _, y0, _, y1 = bbox(mask)
    h = y1 - y0
    start, end = y0 + int(round(lo * h)), y0 + int(round(hi * h))
    widths = mask[start : end + 1].sum(axis=1)
    widths = np.where(widths > 0, widths, np.iinfo(np.int64).max)
    narrowest = widths.min()
    return int(start + np.nonzero(widths == narrowest)[0].max())


def centroid(mask: np.ndarray) -> Pt:
    ys, xs = np.nonzero(mask)
    return float(xs.mean()), float(ys.mean())


def axis_from(origin: Pt, mask: np.ndarray) -> tuple[Pt, float] | None:
    """Direction of the mask's centre line, starting at `origin`, and the mask's reach along it.

    Aims through the centroid first, then fits a line through the midpoints of slices taken
    between 20% and 70% of the reach, so a shoulder cap or a slanted cuff can't tilt it.
    """
    ys, xs = np.nonzero(mask)
    dx, dy = xs.mean() - origin[0], ys.mean() - origin[1]
    norm = float(np.hypot(dx, dy))
    if norm < 1e-6:
        return None
    ux, uy = dx / norm, dy / norm
    t = (xs - origin[0]) * ux + (ys - origin[1]) * uy
    s = (xs - origin[0]) * -uy + (ys - origin[1]) * ux
    step = 0.05 * t.max()
    mid_t, mid_s = [], []
    for lo in np.arange(0.2, 0.7, 0.05) * t.max():
        in_slice = (t >= lo) & (t < lo + step)
        if in_slice.sum() >= 2:
            mid_t.append(t[in_slice].mean())
            mid_s.append((s[in_slice].min() + s[in_slice].max()) / 2)
    if len(mid_t) >= 3:
        k = float(np.polyfit(mid_t, mid_s, 1)[0])
        ux, uy = (ux - k * uy) / np.hypot(1, k), (uy + k * ux) / np.hypot(1, k)
    reach = float(((xs - origin[0]) * ux + (ys - origin[1]) * uy).max())
    return (float(ux), float(uy)), reach
