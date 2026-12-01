# Task 3: Python Prep Service — Regions and Bend Points (`services/garment-prep/`)

Read `00-overview.md` first. Points use the **wearer's** view: in a product photo, image right is the wearer's left.
Run every command from `services/garment-prep/`. Every Python file stays under 150 lines.

### Task 3: Regions and top bend points (pure geometry)

**Files:**
- Create:
  - `pyproject.toml`: Python 3.11; deps `fastapi uvicorn[standard] python-multipart pillow numpy scipy rembg[cpu] transformers torch`; dev deps `pytest httpx`
  - `prep/__init__.py`
  - `prep/constants.py`: region ids as in the contract, `FASHION_SLEEVE = 32`, `REGION_PNG_STEP = 36`, `BAND = 0.03`, `TOP_BAND = 0.05`, `HEM_INSET = 0.2`, `ARM_TO_TORSO = 1.1`, `LEG_TO_WAIST = 2.2`
  - `prep/geometry.py` · `prep/regions.py` · `prep/points_top.py`
- Test: `tests/shapes.py` (synthetic masks), `tests/test_regions.py`, `tests/test_points_top.py`

**Interfaces:**
- Produces:
  - `geometry.band_extremes(mask, from_top: bool, frac: float) -> tuple[Pt, Pt]`: rows in the top or bottom `frac` of the mask's bbox. Returns (image-left-most, image-right-most) pixel, each at the band's mean y.
  - `geometry.contact_centroid(a, b) -> Pt | None`: mean of the `a` pixels that are 4-adjacent to `b`.
  - `geometry.far_point(mask, origin, frac=0.98) -> Pt`: mean of the mask pixels whose distance from `origin` is ≥ `frac` × the maximum distance.
  - `geometry.inset(pt, center_x, k) -> Pt`: moves x toward `center_x` by fraction `k`.
  - `geometry.waist_row(mask, lo=0.2, hi=0.6) -> int`: the narrowest row within that fraction of the bbox height; ties go to the lowest row.
  - `regions.build_regions(alpha: np.ndarray[bool], labels: np.ndarray[int], category: str) -> np.ndarray[uint8]`
  - `points_top.top_points(regions) -> dict[str, tuple[float, float]]`
  - `Pt = tuple[float, float]` as `(x, y)`

`build_regions` for `top`:
- garment = `alpha`
- sleeve = garment & `labels == FASHION_SLEEVE`
- Find the sleeve's connected components (`scipy.ndimage.label`) and drop those under 0.5% of the garment pixels.
- A component whose centroid x is greater than the garment's centre x → `leftSleeve`, otherwise → `rightSleeve`.
- Every other garment pixel → `torso`; non-garment pixels → `none`.

Other categories raise `ValueError("unsupported category")` until Tasks 10 and 13.

**`top_points` algorithm:**
1. `torsoH` is computed only after step 2.
2. Hips: `band_extremes(torso, from_top=False, BAND)`. Image-right → `leftHip`, image-left → `rightHip`. Each is `inset` toward the torso centre x by `HEM_INSET`.
3. For each sleeve that exists:
   - `shoulder = contact_centroid(torso, sleeve)`
   - `end = far_point(sleeve, shoulder)`, `L = |end − shoulder|`
   - `u = (end − shoulder) / L`
   - `torsoH = hipY − mean shoulder y`
   - `wrist = shoulder + u × max(L, ARM_TO_TORSO × torsoH)`
   - `elbow = (shoulder + wrist) / 2`
4. With no sleeves, shoulders come from `band_extremes(torso, from_top=True, TOP_BAND)`, and the result has **no** elbow or wrist keys.

- [ ] **Step 1: Write `tests/shapes.py`**

Builders return arrays 1000 rows × 2000 columns:
- `shirt(sleeve_len)` returns regions. The torso is x 700–1099, y 200–699. Horizontal sleeves span y 200–319: the left sleeve (image right) is x 1100 to 1100+len−1, and the right sleeve is x 700−len to 699.
- `shirt_alpha_labels(sleeve_len)` returns the same shape as `(alpha, labels)`, with sleeves labelled 32.
- `sleeveless()`: the torso only.

- [ ] **Step 2: Write the failing tests**

```python
def test_long_sleeve_wrist_is_sleeve_end():
    p = top_points(shirt(sleeve_len=600))
    assert p["leftShoulder"] == approx((1099, 259.5), abs=3)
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

def test_regions_split_sleeves_by_side():   # tests/test_regions.py
    alpha, labels = shirt_alpha_labels(sleeve_len=300)
    r = build_regions(alpha, labels, "top")
    assert r[260, 1300] == 2 and r[260, 500] == 3 and r[500, 900] == 1 and r[50, 50] == 0
```

- [ ] **Step 3: Run them to verify they fail**

Run: `uv sync && uv run pytest -q`
Expected: FAIL with ImportError (`prep.points_top`, `prep.regions`).

- [ ] **Step 4: Implement** `constants.py`, `geometry.py`, `regions.py` and `points_top.py` from the Interfaces and algorithm above.

- [ ] **Step 5: Verify**

Run: `uv run pytest -q`
Expected: all PASS.

- [ ] **Step 6: Commit**: `git add services/garment-prep && git commit -m "feat: add garment regions and top bend points"`
