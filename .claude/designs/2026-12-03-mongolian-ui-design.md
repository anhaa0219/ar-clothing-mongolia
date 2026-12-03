# Mongolian UI: Design

Date: 2026-12-03 · Owner: chuka-4 · Status: built

## Why

Forum visitors are Mongolian. Today only the feedback form is in Mongolian; the heading, garment
strip, tracking hints, camera errors and the Add clothes form are in English. A visitor who sees
"Step back so your shoulders are visible" may not understand it, and the try-on fails for them.

## Goals

- Every visitor-facing and team-facing text on the page is in Mongolian (Cyrillic).
- Server error messages that reach the screen (`/api/garments`, `/api/feedback`) are Mongolian too.
- Mongolian text renders in the Geist font, not a fallback font.
- `<html lang="mn">`, so screen readers and the browser use Mongolian.

## Non-goals

- A language switcher or English version.
- An i18n library (next-intl etc.). One language, ~40 strings: plain strings in place are simpler.
- Translating code comments, logs (`console.error`), or the FPS badge (a technical number for the team).

## Approaches considered

- **Replace strings in place (chosen):** smallest diff, no new dependency, matches how
  `FeedbackSheet.tsx` is already written.
- **One `src/lib/copy.ts` dictionary:** easy to review in one place, but adds indirection for a
  single-language demo.
- **next-intl:** needed only if we add English later. Rejected for now.

## Font

`src/app/layout.tsx` loads Geist and Geist Mono with `subsets: ['latin']`. Both fonts ship a
`cyrillic` subset. Add `'cyrillic'` to both.

`src/app/globals.css` still has the create-next-app `body { font-family: Arial, … }`, so Geist is
never used at all. Put `var(--font-geist-sans)` first in that list.

## Copy (English → Mongolian)

| Where | English | Mongolian |
| --- | --- | --- |
| page title, metadata | AR Try-On Demo | AR хувцас өмсөж үзэх |
| metadata description | Live AR clothing try-on demo | Камераар хувцсыг өөр дээрээ шууд өмсөж үзэх демо |
| page intro | Pick a garment and see it on you, live. Your camera video never leaves this device. | Хувцсаа сонгоод өөр дээрээ шууд өмсөж үзээрэй. Таны камерын бичлэг энэ төхөөрөмжөөс гарахгүй. |
| page fallback | Loading clothes… | Хувцаснуудыг ачаалж байна… |
| section 1 | Add clothes | Хувцас нэмэх |
| section 2 | Try it on (live) | Өмсөж үзэх (шууд) |
| load failed | Clothes could not load right now. Refresh to try again. | Хувцаснуудыг одоогоор ачаалж чадсангүй. Хуудсаа дахин ачаална уу. |
| empty strip | No clothes yet. Add one above. | Одоогоор хувцас алга байна. |
| shoes badge | Experimental | Туршилтын |
| hint, upper | Step back so your shoulders are visible | Мөр тань харагдахаар хойшоо зай аваарай |
| hint, full | Step back so your whole body is visible | Бүх бие тань харагдахаар хойшоо зай аваарай |
| camera blocked | Camera is blocked. Allow camera access in your browser settings. | Камер хаалттай байна. Хөтчийн тохиргооноос камер ашиглахыг зөвшөөрнө үү. |
| camera failed | The camera could not start. Reload the page to try again. | Камер асаж чадсангүй. Хуудсаа дахин ачаална уу. |
| form: photo | Photo (front view, plain background) | Зураг (урд талаас, энгийн дэвсгэр дээр) |
| form: name / placeholder | Name / Blue tee | Нэр / Цэнхэр футболк |
| form: type | Type | Төрөл |
| types | Top · Pants/shorts · Dress/skirt · Shoes/boots | Цамц · Өмд, шорт · Даашинз, юбка · Гутал |
| form: passcode | Passcode | Нууц код |
| button | Prepare / Preparing… | Бэлтгэх / Бэлтгэж байна… |
| status | Preparing… this takes 5–20 seconds | Бэлтгэж байна… 5–20 секунд болно |
| status | Ready! Scroll down to try it on. | Бэлэн боллоо! Доош гүйлгээд өмсөж үзээрэй. |
| generic error | Something went wrong. Try again. | Алдаа гарлаа. Дахин оролдоно уу. |
| preview caption | N bend points | N нугалах цэг |
| API 503 | Adding clothes only works on the booth laptop | Хувцас нэмэх нь зөвхөн стендийн компьютер дээр ажиллана |
| API 400 | Send the photo as a form upload | Зургаа маягтаар илгээнэ үү |
| API 401 | Wrong passcode | Нууц код буруу байна |
| validation | Choose a photo | Зураг сонгоно уу |
| validation | Use a JPG, PNG or WebP photo | JPG, PNG эсвэл WebP зураг ашиглана уу |
| validation | Photo must be under 10 MB | Зураг 10 MB-аас бага байх ёстой |
| validation | Give the garment a name | Хувцсанд нэр өгнө үү |
| validation | Keep the name under 60 characters | Нэр 60 тэмдэгтээс урт байж болохгүй |
| validation | Pick a garment type | Хувцасны төрлөө сонгоно уу |
| validation | Check the form | Маягтаа шалгана уу |
| prep failed | Try a clearer photo on a plain background | Энгийн дэвсгэр дээр илүү тод зураг авна уу |
| feedback 400 | Please pick a rating | Үнэлгээ сонгоно уу |
| feedback 500 | Could not save your feedback. Try again. | Саналыг хадгалж чадсангүй. Дахин оролдоно уу. |

The empty-strip text drops "Add one above" because the public site hides Add clothes.

## Risks

- Mongolian strings are longer: check the garment strip, tracking hint and buttons on a 375 px phone.
- Tests assert exact English error strings; they change with the copy.
- `docs/booth-runbook.md` quotes the English hints; update it so booth staff match the screen.

## Done when

- No English visitor-facing text left on the page (desktop and 375 px phone).
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` pass.
