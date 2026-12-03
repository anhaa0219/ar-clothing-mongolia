# Booth Runbook: AR Live Try-On Demo

Two ways the demo runs:

- **Booth laptop:** the full app, including **Add clothes** (needs the Python prep service).
- **Public site on Vercel:** try-on and feedback only. Visitors open it from the QR code.

Both read and write the same Supabase project.

## One-time setup

1. **Supabase** (team account): create a project, then in Storage create a **public** bucket named `garments`.
2. **Tables:** put `DATABASE_URL` in `.env.local` and run `npm run db:migrate`.
   Never change tables in the Supabase dashboard.
3. **Python tools on the booth laptop:** install `uv`.
   - With Homebrew: `brew install uv`.
   - Without admin rights: `pip3 install --user uv`, then add `~/Library/Python/3.9/bin` to `PATH`.
   - `uv` downloads Python 3.11 by itself on first run.
4. **Vercel:** connect the repo after the PR is merged to `main`. Set only `DATABASE_URL`,
   `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Do **not** set `PREP_SERVICE_URL` or `UPLOAD_PASSCODE`,
   so the public site hides Add clothes.

## `.env.local` on the booth laptop

All five values (see `.env.example`):

```
DATABASE_URL=          # Supabase transaction pooler URL (port 6543)
SUPABASE_URL=          # https://<project>.supabase.co
SUPABASE_SECRET_KEY=   # server only
UPLOAD_PASSCODE=       # what the team types to add clothes
PREP_SERVICE_URL=http://localhost:8000
```

## Starting it

- **Terminal 1:** `cd services/garment-prep && uv run uvicorn app:app --port 8000`
- **Terminal 2:** `npm run build && npm start`, then open `http://localhost:3000` in Chrome.

## The day before the forum

1. Start both terminals and upload one photo. The first prep downloads about 300 MB of models
   and takes about 2–3 minutes. After that a photo takes a few seconds.
2. Prepare the 4 garments: a top, pants, a dress and boots.
3. Photo rules, because the AI works best on these:
   - front view, laid flat or on an invisible mannequin, no hanger
   - plain background in a colour that contrasts with the garment, even light, no hard shadows
   - sleeves spread out at about 45°, not folded or hanging down
   - shirts: no hanger, and the inside back of the collar must not show above the neckline
     (it lands on the visitor's chin); lay the shirt flat with the collar closed
   - shoes: one shoe from the side; the prep keeps only the largest shoe in the photo
   - at least 1024 px on the long side
4. Check each preview: the red dots should sit on the shoulders, elbows, wrists and hips
   (pants: waist corners, knees, ankles). If a garment looks wrong, retake the photo.
5. Try every garment live. Only keep boots if they look acceptable (they are experimental).
6. Open the Supabase dashboard. Free projects pause after about a week without use.

## Before doors open

- `curl localhost:8000/health` should print `{"ok":true}`.
- Open the public site on one phone and try a garment.
- Laptop: plugged in, sleep and notifications off, other apps closed.

## Booth setup

- A plain wall behind visitors, so nobody walks behind them.
- Light from the front, not a window behind the visitor.
- Webcam at chest height. An external webcam and a big screen work better than the laptop's.
- Floor marks at **1.5 m** (tops) and **2.5 m** (pants, dresses, boots).
- A sign: "Stand on the mark · arms at your sides · turn to face the camera".
- QR code pointing at the **Vercel URL**.
  If it opens inside Messenger, Instagram or Telegram, tap "Open in browser" (in-app browsers may block the camera).

## What visitors see, and what to say

- **"Мөр тань харагдахаар хойшоо зай аваарай"** (or **"Бүх бие тань…"**, "step back so your
  shoulders / whole body are visible"): the tracker can't see the points the garment needs.
  Move back to the floor mark.
- **Turning sideways** squeezes the garment. We only have a front photo, so that's expected.
- **Arms in front of the body** go behind the garment. That's a known limit of this version.
- Logos read reversed because the view is a mirror.
- Phones held at arm's length often can't see the hips. For tops, ask visitors to hold the phone
  a bit lower or prop it up. Full-body garments need a stand or a friend holding the phone.
- When a visitor is done, they press **Үргэлжлүүлэх** (Continue). The Mongolian feedback form then fills the screen and only closes once it is sent. **Дахин эхлэх** (Start again) gets it ready for the next person. It stores no names and no images.

## If something fails

- **Prep fails or the prep service is down:** already prepared garments keep working on the
  laptop and on the public site. Retake the photo or restart terminal 1.
- **Camera blocked:** allow camera access in the browser's site settings and reload.
- **Low fps:** use Chrome, close other tabs, plug in the laptop. The badge shows drawing and tracking fps.
- **Forum Wi-Fi down:** use a phone hotspot. The page needs internet for Supabase and the
  tracking model (about 20 MB, loaded once).

## Tuning (with real people, before the forum)

- Garment width: `BODY_SPREAD` in `src/lib/tryon/bodyFit.ts` (1.2 = 20% wider than the skeleton).
- Collar height: `SEAM_SHOULDER` in `services/garment-prep/prep/constants.py` (0.25 = a quarter
  down the armhole seam). Re-upload garments after changing it.
- Smoothness vs. lag: `OneEuroFilter` defaults in `src/lib/tryon/oneEuro.ts`
  (lower `minCutoff` = smoother, higher `beta` = less lag).
