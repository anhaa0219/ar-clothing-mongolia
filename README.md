# AR Fashion: Live Try-On Demo

A web demo where visitors see clothes on themselves through their camera, live.

- **Add clothes:** upload a front-view garment photo. A Python service (`services/garment-prep`)
  cuts it out, finds the sleeves and legs with an AI model, and marks bend points.
- **Try it on (live):** the browser tracks the body with MediaPipe Pose and bends the garment
  with the arms and legs at 30–60 fps. Camera video never leaves the device.
- **Feedback:** visitors rate the demo; answers are saved without names or images.

Stack: Next.js 16, React 19, TypeScript, Tailwind v4, Drizzle + Supabase, Three.js,
MediaPipe Tasks Vision, and FastAPI (Python 3.11, uv) for garment prep.

## Run it locally

```bash
cp .env.example .env.local      # fill in the values
npm install
npm run dev                     # http://localhost:3000
```

Add clothes also needs the prep service:

```bash
cd services/garment-prep
uv run uvicorn app:app --port 8000
```

## Checks

```bash
npm test && npm run lint && npm run typecheck && npm run build
cd services/garment-prep && uv run pytest -q
```

## Docs

- Booth setup and forum-day steps: [docs/booth-runbook.md](docs/booth-runbook.md)
- Design: [.claude/designs/2026-12-01-ar-live-tryon-demo-design.md](.claude/designs/2026-12-01-ar-live-tryon-demo-design.md)
- Build plan: [.claude/plans/2026-12-01-ar-live-tryon-demo/](.claude/plans/2026-12-01-ar-live-tryon-demo/00-overview.md)
- Team rules: [AGENTS.md](AGENTS.md)
