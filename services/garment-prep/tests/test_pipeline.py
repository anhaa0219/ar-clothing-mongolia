from base64 import b64decode
from io import BytesIO

import numpy as np
import pytest
from PIL import Image

from prep.pipeline import PrepError, run_prep
from tests.fakes import empty_cutout, fake_cutout, fake_segment, full_cutout, jpeg_bytes


def test_prep_returns_points_and_pngs():
    out = run_prep(jpeg_bytes(2000, 1000), "top", cutout_fn=fake_cutout, segment_fn=fake_segment)
    assert {"leftShoulder", "leftHip"} <= set(out["points"])
    parts = Image.open(BytesIO(b64decode(out["partsPng"])))
    assert parts.mode == "L" and set(np.unique(parts)) <= {0, 36, 72, 108}


def test_exif_and_resize():  # Review Focus 3
    out = run_prep(jpeg_bytes(4000, 3000, exif_orientation=6), "top",
                   cutout_fn=full_cutout, segment_fn=fake_segment)
    assert max(out["width"], out["height"]) <= 1024
    assert out["height"] > out["width"]  # rotated to portrait


def test_empty_cutout_raises():
    with pytest.raises(PrepError):
        run_prep(jpeg_bytes(500, 500), "top", cutout_fn=empty_cutout, segment_fn=fake_segment)
