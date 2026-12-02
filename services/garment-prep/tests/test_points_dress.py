from pytest import approx

from prep.points_dress import dress_points
from prep.regions import build_regions
from tests.shapes_lower import dress, dress_alpha_labels


def test_dress_points():
    p = dress_points(dress())
    assert p["leftShoulder"] == approx((619, 107.5), abs=5)
    assert p["leftHip"] == approx((595.1, 420), abs=5)
    assert p["leftKnee"] == approx((595.1, 732.5), abs=6)
    assert p["rightKnee"][0] < p["leftKnee"][0]


def test_dress_regions_split_at_the_waist():
    r = build_regions(*dress_alpha_labels(), "dress")
    assert r[200, 500] == 1 and r[700, 500] == 6
