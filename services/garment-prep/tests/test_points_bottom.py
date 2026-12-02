from math import dist

from pytest import approx

from prep.points_bottom import bottom_points
from prep.regions import build_regions
from tests.shapes_lower import pants, pants_alpha_labels


def mid(a, b):
    return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)


def test_pants_ankle_at_hem():
    assert bottom_points(pants(900))["leftAnkle"] == approx((504.5, 1136), abs=15)


def test_shorts_virtual_ankle():
    p = bottom_points(pants(200))
    assert dist(p["leftHip"], p["leftAnkle"]) == approx(2.2 * 399, abs=10)
    assert p["leftKnee"] == approx(mid(p["leftHip"], p["leftAnkle"]), abs=1)


def test_pants_regions_split_legs_by_side():
    r = build_regions(*pants_alpha_labels(900), "bottom")
    assert r[300, 500] == 4 and r[300, 300] == 5 and r[50, 50] == 0
