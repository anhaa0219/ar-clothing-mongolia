from pytest import approx

from prep.points_top import top_points
from tests.shapes import capped_shirt, shirt, sleeveless, slanted_shirt


def test_long_sleeve_wrist_is_sleeve_end():
    p = top_points(shirt(sleeve_len=600))
    # Shoulder: a quarter of the way down the seam (the tracker's shoulder sits near the shoulder top).
    assert p["leftShoulder"] == approx((1099, 229.5), abs=3)
    assert p["leftWrist"] == approx((1699, 259.5), abs=12)
    assert p["leftElbow"] == approx(((1099 + 1699) / 2, 259.5), abs=12)


def test_short_sleeve_extends_to_virtual_wrist():
    p = top_points(shirt(sleeve_len=150))
    torso_h = p["leftHip"][1] - 259.5
    assert p["leftWrist"][0] - 1099 == approx(1.1 * torso_h, abs=8)


def test_hips_are_inset_hem_corners():
    p = top_points(shirt(sleeve_len=600))
    assert p["leftHip"] == approx((1099 + (899.5 - 1099) * 0.2, 691.5), abs=8)
    assert p["rightHip"][0] < p["leftHip"][0]


def test_sleeveless_top():
    p = top_points(sleeveless())
    assert set(p) == {"leftShoulder", "rightShoulder", "leftHip", "rightHip"}


def assert_arm_slope(p, slope):
    for side, sign in (("left", 1), ("right", -1)):
        dx = p[f"{side}Wrist"][0] - p[f"{side}Elbow"][0]
        dy = p[f"{side}Wrist"][1] - p[f"{side}Elbow"][1]
        assert sign * dx > 0
        assert dy / abs(dx) == approx(slope, abs=0.05)


def test_slanted_sleeve_follows_sleeve_axis():
    # Found with a real flat-lay photo: aiming at the farthest pixel bent the arm toward a cuff corner.
    assert_arm_slope(top_points(slanted_shirt()), 0.5)


def test_shoulder_cap_does_not_tilt_the_arm():
    # Found with a real flat-lay photo: aiming at the sleeve centroid tilted the arm toward the cap.
    assert_arm_slope(top_points(capped_shirt()), 0.5)
