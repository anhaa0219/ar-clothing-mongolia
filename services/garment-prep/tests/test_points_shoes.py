from pytest import approx

from prep.points_shoes import shoe_points
from prep.regions import build_regions
from tests.shapes_lower import boot_alpha_labels


def test_boot_points():
    p = shoe_points(build_regions(*boot_alpha_labels(), "shoes"))
    assert p["leftAnkle"] == approx((459.5, 119.5), abs=6)
    assert p["leftToe"] == approx((799, 594.5), abs=6)
    assert p["leftHeel"] == approx((400, 594.5), abs=6)


def test_noise_blob_is_not_shoe():
    r = build_regions(*boot_alpha_labels(), "shoes")
    assert r[52, 902] == 0 and r[550, 600] == 7
