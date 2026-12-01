# Task 4: Python Prep Service — Models, Pipeline and API (`services/garment-prep/`)

Read `00-overview.md` and `02-prep-geometry.md` first. Run every command from `services/garment-prep/`.

### Task 4: Models, pipeline and the `/prep` API

**Files:**
- Create:
  - `prep/models.py`: `cutout(img) -> RGBA Image` uses a cached `rembg.new_session("u2net")`. `segment(rgb) -> np.ndarray[int]` uses `sayeed99/segformer-b2-fashion` (cached), with logits upsampled to the image size and argmax taken.
  - `prep/encode.py` · `prep/points.py` · `prep/pipeline.py` · `app.py`
- Test: `tests/test_pipeline.py`, `tests/test_app.py`

**Interfaces:**
- Consumes: `build_regions` and `top_points` (Task 3).
- Produces:
  - `points.compute_points(regions, category) -> dict`: dispatches by category. Unsupported → `ValueError`.
  - `pipeline.PrepError(Exception)`
  - `pipeline.run_prep(image_bytes, category, cutout_fn=models.cutout, segment_fn=models.segment) -> dict` with keys `garmentPng`, `partsPng` (base64 str), `width`, `height` (int) and `points` (`{name: [x, y]}`, rounded to 1 decimal)
  - `app.app` (FastAPI):
    - `GET /health` → `{"ok": true}`
    - `POST /prep` (multipart `image`, form `category`) → 200 with the dict above
    - error responses: 400 `{"error": "Unreadable image"}` · 422 `{"error": "No garment found"}` on `PrepError` · 422 for an unsupported category

**`run_prep` steps:**
1. Open the image with Pillow, apply `ImageOps.exif_transpose`, convert to RGB, and downsize so the longest side is ≤ 1024.
2. `cutout_fn` gives the alpha mask: `alpha = A > 127`. If it covers less than 2% of pixels → `PrepError`.
3. Crop the RGBA image and the alpha mask to the alpha bbox plus 16 px padding.
4. `segment_fn` runs on the crop composited over white.
5. `build_regions` → `compute_points`.
6. `garmentPng` is the cropped RGBA. `partsPng` is the regions × 36 as an `L`-mode PNG.

- [ ] **Step 1: Write the failing tests** (fakes return `shapes.shirt_alpha_labels`, so no model downloads)

```python
def test_prep_returns_points_and_pngs():
    out = run_prep(jpeg_bytes(2000, 1000), "top", cutout_fn=fake_cutout, segment_fn=fake_segment)
    assert {"leftShoulder", "leftHip"} <= set(out["points"])
    parts = Image.open(BytesIO(b64decode(out["partsPng"])))
    assert parts.mode == "L" and set(np.unique(parts)) <= {0, 36, 72, 108}

def test_exif_and_resize():           # Review Focus 3
    out = run_prep(jpeg_bytes(4000, 3000, exif_orientation=6), "top",
                   cutout_fn=full_cutout, segment_fn=fake_segment)
    assert max(out["width"], out["height"]) <= 1024
    assert out["height"] > out["width"]  # rotated to portrait

def test_empty_cutout_raises():
    with pytest.raises(PrepError):
        run_prep(jpeg_bytes(500, 500), "top", cutout_fn=empty_cutout, segment_fn=fake_segment)

def test_api_errors(client):          # tests/test_app.py, TestClient with run_prep monkeypatched
    assert client.post("/prep", files={"image": ("a.txt", b"nope")}, data={"category": "top"}).status_code == 400
    assert client.post("/prep", files={"image": ("a.jpg", jpeg_bytes(50, 50))}, data={"category": "hat"}).status_code == 422
```

`fake_cutout` and `fake_segment` scale the `shirt_alpha_labels(300)` arrays to the image they receive. `full_cutout` makes every pixel opaque. The 16 px crop padding is clipped to the image bounds.

- [ ] **Step 2: Run them to verify they fail**

Run: `uv run pytest -q`
Expected: FAIL with ImportError.

- [ ] **Step 3: Implement** `models.py`, `encode.py`, `points.py`, `pipeline.py` and `app.py`.

- [ ] **Step 4: Verify**

Run: `uv run pytest -q`
Expected: all PASS.

- [ ] **Step 5: Smoke test with a real photo**

The first run downloads about 300 MB of models.
1. Run `uv run uvicorn app:app --port 8000`.
2. In another terminal: `curl -s -F image=@tee.jpg -F category=top localhost:8000/prep | head -c 400`
   Expected: JSON with `points.leftShoulder`.
3. Note the time per photo (target 5–20 s).

- [ ] **Step 6: Commit**: `git add services/garment-prep && git commit -m "feat: add garment prep pipeline and API"`
