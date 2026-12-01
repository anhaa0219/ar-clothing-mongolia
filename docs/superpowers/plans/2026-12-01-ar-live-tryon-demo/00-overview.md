# AR Live Try-On Forum Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One demo page where the team uploads garment photos, a Python AI service on the booth laptop
prepares them, and visitors try them on in a live camera view where the garment bends with their body.

**Architecture:** `src/app/page.tsx` composes two features. **AddClothes** sends a photo to
`POST /api/garments`, which calls the local FastAPI prep service (rembg cut-out, segformer sleeves,
geometry bend points) and stores the result in Supabase Storage plus a Drizzle `garments` row.
**LiveTryOn** runs MediaPipe Pose in the browser, smooths landmarks (One Euro), skins a garment grid
on the CPU (linear blend skinning) and draws it with Three.js. None of the per-frame work touches React state.

**Tech Stack:** Next.js 16.4 (App Router, `cacheComponents: true`), React 19.3, TypeScript, Tailwind v4,
Drizzle ORM + postgres-js, Supabase (Postgres, Storage), zod, three, @mediapipe/tasks-vision, Vitest ·
Python 3.11, uv, FastAPI, rembg, transformers + torch (CPU), numpy, scipy, Pillow, pytest.

**Spec:** `docs/superpowers/specs/2026-12-01-ar-live-tryon-demo-design.md`

**Plan files** (split to respect the 150-line rule):
`01-foundation.md` (Tasks 1–2) · `02-prep-geometry.md` (3) · `03-prep-api.md` (4) · `04-upload.md` (5–6) ·
`05-tryon-core.md` (7–8) · `06-tryon-page.md` (9) · `07-p1.md` (10–12) · `08-p2.md` (13)

## Global Constraints

- Every file (TS, TSX, Python, Markdown, config) is at most **150 lines**. One React component per file, named like the file.
- Route folders use `_component/` (UI only) and `_feature/` (state and data), each with an `index.ts` barrel. `page.tsx` only composes features.
- Only `src/db/`, `src/lib/`, `src/app/api/` and server actions touch the DB or secrets. No `any`. No `console.log` (`console.error` is fine).
- Validate server input with zod. Wrap outside calls in `try/catch`. Users never see raw errors.
- Next 16 Cache Components: a server component that reads the DB or request-time env calls `await connection()` (from `next/server`) and sits inside `<Suspense>`.
- Read `node_modules/next/dist/docs/` before using a Next API you have not checked (AGENTS.md).
- Commits: `type: what changed` on your own branch (`Ankh-2`). Never push to `main`.
- Render target: **60 fps drawing, 30+ fps tracking** on the laptop. React state updates from the engine happen **at most twice per second**.
- Camera video never leaves the device. No visitor images or names are stored.
- Uploads: JPG, PNG or WebP, at most 10 MB. Prep timeout: 60 s.
- User-facing copy (exact):
  - prep failure: "Try a clearer photo on a plain background"
  - prep service missing: "Adding clothes only works on the booth laptop"
  - lost tracking, `upper` framing: "Step back so your shoulders are visible"
  - lost tracking, `full` framing: "Step back so your whole body is visible"
  - camera blocked: "Camera is blocked. Allow camera access in your browser settings."

## Shared Contract (Task 1 defines it; every lane uses it)

- **Points** are named from the **wearer's** point of view, in garment-image pixels (they may lie outside the image).
  In a front-view product photo the wearer's **left** is the **image right**.
- The tracker works in raw (unmirrored) camera pixels. The stage container (video plus canvas) is mirrored
  with CSS `scaleX(-1)`, so garment and body flip together like a real mirror.
- **Region ids** (`parts.png` is 8-bit grayscale, pixel value = id × 36):
  0 none, 1 torso, 2 leftSleeve, 3 rightSleeve, 4 leftLeg, 5 rightLeg, 6 skirt, 7 shoe.

| category | required points | optional | visible ≥ 0.5 | bones (kind: points) | layer | framing | widthPair |
| --- | --- | --- | --- | --- | --- | --- | --- |
| top | LS RS LH RH | LE RE LW RW | LS RS LH RH | torso quad: LS RS RH LH · leftUpperArm: LS LE · leftForearm: LE LW · rightUpperArm: RS RE · rightForearm: RE RW | 2 | upper | LS RS |
| bottom | LH RH LK RK LA RA | — | LH RH LK RK | pelvis: RH LH · leftThigh: LH LK · leftShin: LK LA · rightThigh: RH RK · rightShin: RK RA | 1 | full | LH RH |
| dress | LS RS LH RH LK RK | LE RE LW RW | LS RS LH RH | torso quad as top · skirt quad: LH RH RK LK · arm bones as top | 2 | full | LS RS |
| shoes | leftAnkle leftHeel leftToe | — | leftAnkle rightAnkle | shaft: leftHeel leftAnkle · foot: leftHeel leftToe | 3 | full | none |

(LS = leftShoulder, LE = leftElbow, LW = leftWrist, LH = leftHip, LK = leftKnee, LA = leftAnkle; R* likewise.)
A bone is used only if all of its points exist. `REGION_BONES`: torso → [torso]; leftSleeve → [torso,
leftUpperArm, leftForearm]; rightSleeve likewise; leftLeg → [pelvis, leftThigh, leftShin]; rightLeg
likewise; skirt → [torso, skirt]; shoe → [shaft, foot]; none → all bones of the garment.

## Review Focus

1. **Visitor too close, wrists off-frame:** the garment keeps rendering if the `visible` points pass. Test in Task 7 (`hasVisiblePoints`).
2. **Sleeveless top, or the model finds no sleeve:** prep still succeeds with shoulders and hips only, and skinning uses the torso bone alone. Tests in Task 3 (`test_sleeveless_top`) and Task 8 (`bonesFor`).
3. **Phone photo, rotated by EXIF and 4000 px wide:** prep applies EXIF rotation and downsizes to ≤ 1024 px. Test in Task 4 (`test_exif_and_resize`).
4. **Person turned sideways (shoulders overlap) or limb collapsed to a point:** skinning output stays finite (no NaN). Test in Task 8 (`degenerate pose`).
5. **Prep service down or timing out:** the row is marked failed, the user sees the friendly copy, and ready garments still load. Tests in Task 5 (`createGarment` failure, route 503).

## Order and Lanes

Build in priority order: P0 is Tasks 1–9, P1 is Tasks 10–12, P2 is Task 13. Each level works end to end before the next starts.
Task 1 comes first. After it, three lanes run in parallel on separate branches:

- **Python:** 3 → 4 → 10 (Python part) → 13 (Python part)
- **Upload:** 2 → 5 → 6 (needs Supabase credentials)
- **Try-on:** 7 → 8 → 9 (needs no accounts)

Task 9's final check needs a garment from Tasks 4–6.
Tasks 3, 4, 7 and 8 can start before Supabase and Vercel exist.
