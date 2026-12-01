# Tasks 1–2: Foundation

Read `00-overview.md` first (Global Constraints, Shared Contract).

### Task 1: Tooling and the garment contract

**Files:**
- Modify: `package.json`, `eslint.config.mjs`, `.gitignore`, `next.config.ts`
- Create: `vitest.config.mts`, `.env.example`, `src/types/garment.ts`, `src/lib/garments/categories.ts`
- Test: `src/lib/garments/categories.test.ts`

**Interfaces:**
- Produces, in `src/types/garment.ts`:
  - `GarmentCategory = 'top' | 'bottom' | 'dress' | 'shoes'`
  - `PointName`: the 16 names `left|right` × `Shoulder Elbow Wrist Hip Knee Ankle Heel Toe`, camelCase, e.g. `leftShoulder`
  - `Point = [number, number]` · `GarmentPoints = Partial<Record<PointName, Point>>`
  - `BoneName = 'torso' | 'skirt' | 'pelvis' | 'leftUpperArm' | 'leftForearm' | 'rightUpperArm' | 'rightForearm' | 'leftThigh' | 'leftShin' | 'rightThigh' | 'rightShin' | 'shaft' | 'foot'`
  - `interface Garment { id: string; name: string; category: GarmentCategory; layer: number; imageUrl: string; partsUrl: string; width: number; height: number; points: GarmentPoints }`
- Produces, in `src/lib/garments/categories.ts`:
  - `LANDMARK_INDEX: Record<PointName, number>`: shoulders 11/12, elbows 13/14, wrists 15/16, hips 23/24, knees 25/26, ankles 27/28, heels 29/30, toes (foot index) 31/32. Left is the lower number.
  - `REGION` (`as const`: none 0 … shoe 7) · `type RegionId` · `REGION_PNG_STEP = 36`
  - `interface BoneDef { name: BoneName; kind: 'segment' | 'quad'; points: PointName[] }`
  - `interface CategoryTemplate { required: PointName[]; optional: PointName[]; visible: PointName[]; bones: BoneDef[]; layer: number; framing: 'upper' | 'full'; widthPair: [PointName, PointName] | null }`
  - `CATEGORY_TEMPLATES: Record<GarmentCategory, CategoryTemplate>` and `REGION_BONES: Record<RegionId, BoneName[]>`, both with the values from the Shared Contract table

- [ ] **Step 1: Install dependencies**

Run: `npm i drizzle-orm postgres @supabase/supabase-js zod three && npm i -E @mediapipe/tasks-vision && npm i -D vitest drizzle-kit dotenv @types/three`
Expected: installs without peer-dependency errors. `@mediapipe/tasks-vision` is pinned to an exact version, with no `^`.

- [ ] **Step 2: Add tooling config**

- In `package.json` scripts: `"test": "vitest run"`, `"typecheck": "tsc --noEmit"`, `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`.
- In `vitest.config.mts`: `environment: 'node'`, `include: ['src/**/*.test.ts']`, and alias `@` → `./src`.
- In `eslint.config.mjs`, add a rules block:
  - `max-lines: ['error', { max: 150, skipBlankLines: false, skipComments: false }]`
  - `'@typescript-eslint/no-explicit-any': 'error'`
  - `'no-console': ['warn', { allow: ['error'] }]`
  - `eqeqeq: 'error'`, `'prefer-const': 'error'`
- In `.gitignore`, add `!.env.example` under `.env*`.
- In `.env.example`, list `DATABASE_URL=`, `SUPABASE_URL=`, `SUPABASE_SECRET_KEY=`, `UPLOAD_PASSCODE=` and `PREP_SERVICE_URL=`, each with a one-line comment.
- In `next.config.ts`, add `images.remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/garments/**' }]`.

- [ ] **Step 3: Write the failing test** (`src/lib/garments/categories.test.ts`)

```ts
it('maps points to MediaPipe landmark indices', () => {
  expect(LANDMARK_INDEX.leftShoulder).toBe(11);
  expect(LANDMARK_INDEX.rightHip).toBe(24);
  expect(LANDMARK_INDEX.leftToe).toBe(31);
});
it('bones only use points the template declares', () => {
  for (const t of Object.values(CATEGORY_TEMPLATES)) {
    const known = new Set([...t.required, ...t.optional]);
    for (const bone of t.bones) for (const p of bone.points) expect(known.has(p)).toBe(true);
  }
});
it('has the contract values', () => {
  expect(CATEGORY_TEMPLATES.top.required).toEqual(['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip']);
  expect(CATEGORY_TEMPLATES.bottom.layer).toBe(1);
  expect(CATEGORY_TEMPLATES.shoes.widthPair).toBeNull();
  expect(CATEGORY_TEMPLATES.dress.bones.find((b) => b.name === 'skirt')?.points)
    .toEqual(['leftHip', 'rightHip', 'rightKnee', 'leftKnee']);
  expect(REGION_BONES[REGION.leftSleeve]).toEqual(['torso', 'leftUpperArm', 'leftForearm']);
});
```

- [ ] **Step 4: Run it to verify it fails**

Run: `npm test -- categories`
Expected: FAIL, because `./categories` cannot be resolved.

- [ ] **Step 5: Implement `src/types/garment.ts` and `src/lib/garments/categories.ts`** from the Interfaces block and the Shared Contract table.

- [ ] **Step 6: Verify**

Run: `npm test && npm run lint && npm run typecheck`
Expected: tests PASS, and lint and typecheck report no errors.

- [ ] **Step 7: Commit**: `git add -A && git commit -m "chore: add tooling and garment contract"`

### Task 2: Database schema and migration

**Files:**
- Create: `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, `drizzle/` (generated)

**Interfaces:**
- Produces, in `src/db/schema.ts`. All tables call `.enableRLS()`; there are no policies, because the server connects as the Postgres owner.
  - `garmentCategoryEnum` (`garment_category`: top, bottom, dress, shoes)
  - `garmentStatusEnum` (`garment_status`: processing, ready, failed)
  - `lookedRealEnum` (`looked_real`: yes, somewhat, no)
  - `garments`:
    - `id` uuid pk defaultRandom · `name` text notNull · `category` notNull · `layer` integer notNull
    - `originalUrl` · `imageUrl` · `partsUrl` (text, nullable)
    - `width` · `height` (integer, nullable)
    - `points` jsonb `$type<GarmentPoints>()` (nullable)
    - `status` notNull default `processing` · `createdAt` timestamptz notNull defaultNow
  - `feedback`:
    - `id` uuid pk · `createdAt` timestamptz notNull defaultNow
    - `garmentId` uuid, references `garments.id`, onDelete set null
    - `rating` integer notNull · `lookedReal` notNull · `comment` text (nullable)
    - `deviceType` text notNull · `avgFps` integer (nullable)
- Produces, in `src/db/index.ts`: `db = drizzle({ connection: { url: process.env.DATABASE_URL!, prepare: false }, casing: 'snake_case', schema })`.
  `prepare: false` is required by the Supabase transaction pooler.

- [ ] **Step 1: Write the schema and connection** as above. Use the drizzle-orm `pg-core` column builders, and `casing: 'snake_case'` so TS names stay camelCase.

- [ ] **Step 2: Write `drizzle.config.ts`**

Use `dotenv` to load `.env.local`. Set `dialect: 'postgresql'`, `schema: './src/db/schema.ts'`, `out: './drizzle'`, `casing: 'snake_case'` and `dbCredentials.url: process.env.DATABASE_URL!`.

- [ ] **Step 3: Generate the migration**

Run: `npm run db:generate`
Expected: one SQL file in `drizzle/` that creates 3 enums and 2 tables (snake_case columns, `ENABLE ROW LEVEL SECURITY` on both), plus a foreign key from `feedback.garment_id`.

- [ ] **Step 4: Apply it** (needs `DATABASE_URL` in `.env.local`)

Run: `npm run db:migrate`
Expected: the Supabase Table Editor shows `garments` and `feedback`. Then, in Supabase Storage, create a **public** bucket named `garments`. That's storage, not tables, so the dashboard is fine.

- [ ] **Step 5: Verify and commit**

Run `npm run typecheck`, then `git add -A && git commit -m "feat: add garments and feedback tables"`
