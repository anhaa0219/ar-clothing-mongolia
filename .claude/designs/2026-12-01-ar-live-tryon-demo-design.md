# AR Live Try-On: Forum Demo Design

Date: 2026-12-01 · Deadline: before the forum · Status: approved

## Why

We show the live AR try-on to real people at a forum and collect their feedback before we build the
rest of the product (full admin, booking). The demo is unfinished on purpose. The goal is to learn
whether people find it useful and real enough.

## Goals

- One demo page with two sections: **top: add clothes** (upload a photo or take one with a phone),
  **bottom: live camera try-on** where visitors wear those clothes.
- An uploaded photo is prepared **automatically by a Python AI service** (cut-out, parts, bend points).
- The garment **bends with the body** (sleeves at elbows, pant legs at knees), not a flat sticker.
- Smooth in the browser: **target 60 fps drawing, 30+ fps body tracking** on the booth laptop,
  30 fps on mid-range phones.
- Runs on the **booth laptop** and on **visitors' phones** through a QR code.
- Visitors can leave short feedback, saved with device and fps.

## Non-goals (after the forum)

Login and real admin roles, booking, search, photo-realistic AI try-on, 3D garments, arms showing
in front of clothes (occlusion), cloth physics, multi-angle garment photos (front view only).

## Anti-goals (fails even if it "works")

- Garment shakes or jumps. Smoothness matters more than exact fit.
- Try-on breaks when the AI service is slow or asleep. Already-prepared garments must always load.
- Visitors' camera video leaves the device. Tracking runs in the browser; we store no camera images.

## Approaches considered

- **Bending:** cut pieces (gaps show at joints, rejected) · **one bending mesh with linear blend
  skinning (chosen)** · AI image per frame (1 to 2 fps, rejected).
- **Prep:** **Python service with `segformer-b2-fashion` (chosen by the team)** · convert the model
  to ONNX and run it in TypeScript · garment shape rules with no part model.
- **Hosting prep:** **booth laptop, $0 (chosen)** · HF PRO Docker Space, $9/month (free accounts can no
  longer run Docker Spaces) · HF CPU Upgrade, about $22/month.

## Priorities and cut lines

Each level must work end to end before the next. Whatever is done by forum day is shown.

| Order | Scope |
| --- | --- |
| P0 | Upload section → Python prep → Supabase; camera section with **tops** on the laptop |
| P1 | **Pants/shorts**, **dresses/skirts**, phone layout, Vercel + QR code, feedback form |
| P2 | **Boots/shoes** as "experimental", shown only if they look acceptable when tested |
| Last | Test on the laptop and 3+ phones in forum-like light, fix issues |

For the forum, the team prepares 4 garments (one per type) by uploading photos before the event.

## Page layout (`src/app/page.tsx`, QR code points here)

```
┌──────────────────────────────────────────────┐
│ 1. Add clothes                               │
│ [ Upload or take photo ]  Name [_________]   │
│ Type [Top ▾]  Passcode [____]  [ Prepare ]   │
│ ⏳ Preparing… (5–20 s) → ✅ preview + points  │
├──────────────────────────────────────────────┤
│ 2. Try it on (live)                          │
│ ┌──────────────────────────────┐  [tee]      │
│ │   camera + bending garment   │  [pants]    │
│ │   fps 58 · "step back"       │  [dress]    │
│ └──────────────────────────────┘  [boots]    │
│               [ Give feedback ]              │
└──────────────────────────────────────────────┘
```

On phones the sections stack and the garment list becomes a horizontal strip under the camera.
The photo input uses `accept="image/*" capture="environment"`, so phones offer the camera directly.

## How it works

### 1. Add clothes (`src/app/_feature/AddClothes`)

1. Admin picks a photo (front view, plain background), a name, a type, and enters the demo passcode.
2. `POST /api/garments` (zod: image ≤ 10 MB, type, name, passcode = `UPLOAD_PASSCODE` env).
3. The route saves the original to Supabase Storage, calls the prep service, saves its results
   (`garment.png`, `parts.png`, points) to Storage, and inserts a `garments` row as `ready`.
   On failure the row is `failed` and the UI shows "Try a clearer photo on a plain background".

### 2. Python prep service (`services/garment-prep/`, FastAPI, runs on the booth laptop)

`POST /prep` (image + type) → `{ garmentPng, partsPng, width, height, points }`. Stateless, no secrets.

1. Cut out the background with `rembg` → transparent `garment.png`.
2. `sayeed99/segformer-b2-fashion` → part masks (sleeve, top, pants, dress, shoe) → `parts.png`.
3. Bend points from the masks with geometry, one module per type:
   top: shoulders (sleeve meets body), elbows (sleeve middle), wrists (sleeve end), hips (hem corners) ·
   bottom: waist corners, knees, ankles · dress: shoulders, waist, hem · shoes: ankle, heel, toe.
4. Runs on the laptop CPU (about 5–20 s per photo) at `PREP_SERVICE_URL=http://localhost:8000`.
   Admins upload from a local copy of the site on that laptop; it writes to the same Supabase.
   The public Vercel site has no `PREP_SERVICE_URL`, so it hides the upload section and only reads.

### 3. Garment data (Drizzle + Supabase), the contract between teammates

`garments`: `id, name, category (top|bottom|dress|shoes), layer, originalUrl, imageUrl, partsUrl,
width, height, points (jsonb), status (processing|ready|failed), createdAt`.

`points` uses MediaPipe landmark names from the **wearer's** point of view, in image pixels:
`{ "leftShoulder": [312, 140], "rightShoulder": [712, 140], "leftElbow": [210, 330], ... }`

| Category | Points → MediaPipe landmarks | Layer |
| --- | --- | --- |
| top | shoulders 11/12, elbows 13/14, wrists 15/16, hips 23/24 | 2 |
| bottom | hips 23/24, knees 25/26, ankles 27/28 | 1 |
| dress | shoulders 11/12, hips 23/24, knees 25/26 (+ ankles 27/28 if long) | 2 |
| shoes | ankle 27/28, heel 29/30, toe 31/32 (one shoe, mirrored for the other foot) | 3 |

### 4. Live try-on (`src/app/_feature/LiveTryOn`)

- Mirrored camera `<video>` with a transparent WebGL canvas on top (Three.js, orthographic).
- **Tracking:** MediaPipe Pose Landmarker `lite`, GPU, VIDEO mode, once per new video frame
  (`requestVideoFrameCallback`).
- **Smoothing:** One Euro filter per landmark. The 60 Hz render loop eases toward the latest pose,
  so drawing stays smooth when tracking is slower.
- **Bending:** garment on a ~30×40 vertex grid. Weights to bones come from the points, and
  `parts.png` keeps sleeve vertices on arm bones and body vertices on the torso. CPU skinning.
- **No per-frame React state:** pose, smoothing and drawing live in refs and plain modules.
- Lost tracking: fade out, show "Step back so your shoulders are visible". Bottoms, dresses and
  shoes show "Step back so your whole body is visible".

### 5. Feedback (P1)

"How was it?" sheet: rating 1 to 5, "Did it look real?" (yes/somewhat/no), optional comment.
Server action + zod → `feedback`: `id, createdAt, garmentId, rating, lookedReal, comment,
deviceType, avgFps`. No names, no images.

## Prerequisites (before building)

- Team accounts: **Supabase** (DB + public Storage bucket `garments`) and **Vercel**.
- 4 front-view garment photos (top, pants, dress, boots) on a plain background, by hand or taken IRL.
- Python 3.11 + uv on the booth laptop and for whoever works on the prep service.

## Left to the builder

Smoothing constants, grid density, garment scale vs. shoulder width, styling, Vercel function
upload route timeout (prep runs locally, so it can wait up to 60 s),
how files are split to stay under 150 lines (applies to Python too).
