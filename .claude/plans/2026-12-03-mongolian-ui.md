# Mongolian UI: Build Plan

**Spec:** `.claude/designs/2026-12-03-mongolian-ui-design.md` (the copy table there is the source of truth)
**Branch:** `chuka-4` · one PR, under 300 changed lines.

## Task 1: Font and language

- [x] `src/app/layout.tsx`: add `'cyrillic'` to the Geist and Geist Mono `subsets`.
- [x] `<html lang="mn">`, Mongolian `metadata.title` and `description`.
- [x] `src/app/globals.css`: `body` font starts with `var(--font-geist-sans)` (today it is Arial only).

## Task 2: Page and features

- [x] `src/app/page.tsx`: heading, intro, `Loading clothes…` fallback.
- [x] `src/app/_feature/AddClothes.tsx`: section title.
- [x] `src/app/_feature/AddClothesForm.tsx`: category labels, field labels, placeholder, button,
      status lines, generic error.
- [x] `src/app/_feature/LiveTryOn.tsx`: section title, load-failed line.
- [x] `src/app/_feature/TryOnStage.tsx`: `CAMERA_BLOCKED`, `START_FAILED`.

## Task 3: Components

- [x] `src/app/_component/TrackingHint.tsx`: both hints.
- [x] `src/app/_component/GarmentStrip.tsx`: empty text, `Experimental` badge.
- [x] `src/app/_component/GarmentPreview.tsx`: bend-points caption.

## Task 4: Server messages and their tests

- [x] `src/lib/garments/validation.ts`: all zod messages, passcode, fallback.
- [x] `src/lib/garments/createGarment.ts`: `PREP_FAILED_MESSAGE`.
- [x] `src/app/api/garments/route.ts`: 503 and 400 messages.
- [x] `src/app/api/feedback/route.ts`: 400 and 500 messages.
- [x] Update the expected strings in `validation.test.ts`, `createGarment.test.ts`,
      `api/garments/route.test.ts`, `api/feedback/route.test.ts`.

## Task 5: Docs

- [x] `docs/booth-runbook.md`, "What visitors see": quote the Mongolian hints so booth staff match the screen.

## Task 6: Check

- [x] `npm test && npm run lint && npm run typecheck && npm run build`
- [x] Run the app, look at desktop and 375 px phone width: no English left, nothing overflows.
- [x] `grep` the diff for leftover English user-facing strings.
- [ ] Commit `feat: translate the demo UI to Mongolian`, push `chuka-4`, open a PR with a screenshot.
