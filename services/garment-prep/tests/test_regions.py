from prep.regions import build_regions
from tests.shapes import shirt_alpha_labels


def test_regions_split_sleeves_by_side():
    alpha, labels = shirt_alpha_labels(sleeve_len=300)
    r = build_regions(alpha, labels, "top")
    assert r[260, 1300] == 2 and r[260, 500] == 3 and r[500, 900] == 1 and r[50, 50] == 0
