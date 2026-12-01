# Tasks 5–6: Upload Backend and the Add Clothes Section

Read `00-overview.md` first. Needs Task 1 and Task 2. Task 6's manual check also needs Task 4 running.

### Task 5: Upload backend (`POST /api/garments`)

**Files:**
- Create:
  - `src/lib/supabase.ts`: `getSupabase()`, a lazy server client from `SUPABASE_URL` and `SUPABASE_SECRET_KEY`
  - `src/lib/garments/validation.ts`, `prepClient.ts`, `storage.ts`, `repo.ts`, `createGarment.ts`
  - `src/app/api/garments/route.ts`
- Test: `validation.test.ts`, `prepClient.test.ts`, `createGarment.test.ts` (next to their files), `src/app/api/garments/route.test.ts`

**Interfaces:**
- Consumes: `CATEGORY_TEMPLATES`, `Garment`, `GarmentPoints` (Task 1); `db`, `garments` (Task 2).
- Produces:
  - `parseUploadForm(form: FormData, expectedPasscode: string): UploadParse`
    - `UploadParse = { ok: true; data: UploadInput } | { ok: false; status: 400 | 401; error: string }`
    - `UploadInput = { image: File; name: string; category: GarmentCategory }`: name trimmed, 1–60 chars
  - `prepResultSchema(category)` (zod; base64 PNG strings; `points` must contain every `required` point of the category)
  - `type PrepResult = { garmentPng: Uint8Array; partsPng: Uint8Array; width: number; height: number; points: GarmentPoints }`
  - `class PrepError extends Error`
  - `requestPrep(image: File, category: GarmentCategory, opts: { baseUrl: string; timeoutMs?: number; fetchImpl?: typeof fetch }): Promise<PrepResult>`
    - posts multipart `image` and `category` to `${baseUrl}/prep`, default timeout 60 000 ms (`AbortSignal.timeout`)
    - throws `PrepError` on network failure, non-200, or a bad shape
  - `uploadGarmentFile(path: string, data: Blob | Uint8Array, contentType: string): Promise<string>`
    - uploads to bucket `garments` with `upsert: true` and returns the public URL
  - repo:
    - `insertProcessingGarment({ name, category, layer }): Promise<string>`
    - `markGarmentReady(id: string, data: ReadyData): Promise<Garment>`
    - `markGarmentFailed(id: string): Promise<void>`
    - `listReadyGarments(): Promise<Garment[]>`: newest first
    - `ReadyData = { originalUrl; imageUrl; partsUrl; width; height; points }`
  - `createGarment(input: UploadInput, deps: CreateGarmentDeps): Promise<{ ok: true; garment: Garment } | { ok: false; error: string }>`
    - `CreateGarmentDeps` = `{ requestPrep, upload, insertProcessing, markReady, markFailed }` with the signatures above (`requestPrep` already bound to `baseUrl`)
    - Stores files at `<id>/original.<jpg|png|webp>`, `<id>/garment.png` and `<id>/parts.png`.
    - Any thrown error → `markFailed(id)`, then `console.error`, then the friendly copy.
  - `POST(request: Request): Promise<Response>`:
    - 503 when `PREP_SERVICE_URL` is empty
    - parse errors use their own status
    - 422 `{ error }` when `createGarment` fails
    - 201 `{ garment }` on success

- [ ] **Step 1: Write the failing tests**

```ts
// validation.test.ts — jpg(n) builds an n-byte image/jpeg File; form({...}) builds FormData
expect(parseUploadForm(form({ image: jpg(10), name: 'Tee', category: 'top', passcode: 'x' }), 'secret'))
  .toEqual({ ok: false, status: 401, error: 'Wrong passcode' });
expect(parseUploadForm(form({ ...valid, image: jpg(10 * 1024 * 1024 + 1) }), 'secret'))
  .toMatchObject({ ok: false, status: 400, error: 'Photo must be under 10 MB' });
expect(parseUploadForm(form({ ...valid, image: gif(10) }), 'secret'))
  .toMatchObject({ status: 400, error: 'Use a JPG, PNG or WebP photo' });
expect(parseUploadForm(form({ ...valid, category: 'hat' }), 'secret')).toMatchObject({ ok: false, status: 400 });
expect(parseUploadForm(form({ ...valid, name: '  Tee ' }), 'secret')).toMatchObject({ ok: true, data: { name: 'Tee' } });
expect(prepResultSchema('top').safeParse({ ...prepJson, points: { leftShoulder: [1, 2] } }).success).toBe(false);

// prepClient.test.ts — 'aGk=' is base64 for "hi"
const fetchImpl = vi.fn(async () => Response.json({ ...prepJson, garmentPng: 'aGk=' }));
const out = await requestPrep(jpg(10), 'top', { baseUrl: 'http://prep', fetchImpl });
expect(fetchImpl.mock.calls[0][0]).toBe('http://prep/prep');
expect(Array.from(out.garmentPng)).toEqual([104, 105]);
await expect(requestPrep(jpg(10), 'top', { baseUrl: 'http://prep',
  fetchImpl: async () => new Response('boom', { status: 500 }) })).rejects.toBeInstanceOf(PrepError);

// createGarment.test.ts — fake deps; insertProcessing resolves 'g1', upload resolves `https://cdn/${path}`
expect(d.upload.mock.calls.map((c) => c[0])).toEqual(['g1/original.jpg', 'g1/garment.png', 'g1/parts.png']);
expect(d.markReady).toHaveBeenCalledWith('g1', expect.objectContaining({ imageUrl: 'https://cdn/g1/garment.png' }));
// Review Focus 5: prep failure
d.requestPrep.mockRejectedValue(new PrepError('timeout'));
expect(await createGarment(input, d)).toEqual({ ok: false, error: 'Try a clearer photo on a plain background' });
expect(d.markFailed).toHaveBeenCalledWith('g1');

// route.test.ts — vi.mock('@/db') and vi.mock('@/lib/supabase'); vi.stubEnv per case
vi.stubEnv('PREP_SERVICE_URL', '');
const res = await POST(new Request('http://x/api/garments', { method: 'POST', body: new FormData() }));
expect(res.status).toBe(503);
expect(await res.json()).toEqual({ error: 'Adding clothes only works on the booth laptop' });
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npm test`
Expected: FAIL, because the modules are missing.

- [ ] **Step 3: Implement** the files from the Interfaces block. The layer comes from `CATEGORY_TEMPLATES[category].layer`.

- [ ] **Step 4: Verify**

Run: `npm test && npm run lint && npm run typecheck`
Expected: all PASS, no errors.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: add garment upload API"`

### Task 6: Page skeleton and the Add Clothes section

**Files:**
- Modify: `src/app/page.tsx` (replace the starter), `src/app/layout.tsx` (title "AR Try-On Demo")
- Create: `src/app/_feature/AddClothes.tsx`, `AddClothesForm.tsx`, `index.ts`; `src/app/_component/SectionHeading.tsx`, `GarmentPreview.tsx`, `index.ts`

**Interfaces:**
- Consumes: `POST /api/garments` (Task 5), `Garment` (Task 1).
- Produces:
  - `AddClothes()`: a server component. It awaits `connection()` and returns `null` when `PREP_SERVICE_URL` is unset, otherwise `<AddClothesForm />`.
  - `AddClothesForm()`: a client component with these fields:
    - Photo: `accept="image/jpeg,image/png,image/webp" capture="environment"`
    - Name
    - Type: Top → `top`, Pants/shorts → `bottom`, Dress/skirt → `dress`, Shoes/boots → `shoes`
    - Passcode
    - a **Prepare** button
  - Status copy: "Preparing… this takes 5–20 seconds", then "Ready! Scroll down to try it on.", or the API's `error` text. On success it calls `router.refresh()`.
  - `GarmentPreview({ garment })`: the garment image with a 6 px dot on each point, scaled by rendered width ÷ `garment.width`.
  - `SectionHeading({ step, title })`
  - `page.tsx` renders `<main>` containing `<Suspense fallback={null}><AddClothes /></Suspense>`. Task 9 adds the try-on section below it.

- [ ] **Step 1: Implement** the components above. Use Tailwind; each file stays under 150 lines.

- [ ] **Step 2: Verify it builds**

Run: `npm run lint && npm run typecheck && npm run build`
Expected: no errors and no "blocking-route" warning.

- [ ] **Step 3: Manual check, without a prep service**

Run `npm run dev` with `PREP_SERVICE_URL` unset.
Expected: the Add Clothes section is not shown.

- [ ] **Step 4: Manual check, with the prep service**

With Task 4 running and `PREP_SERVICE_URL=http://localhost:8000`, upload a T-shirt photo.
Expected:
- the preview shows dots on the shoulders, elbows, wrists and hips
- Supabase has a `ready` row and 3 files under `garments/<id>/`
- a wrong passcode shows "Wrong passcode"

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: add clothes upload section"`
