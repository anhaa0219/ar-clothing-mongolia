<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AR Fashion: Team Rules

These rules apply to every teammate and every AI agent (Claude, Codex, Cursor, etc.) in this repo.
`CLAUDE.md` imports this file, so this is the single source of truth. Edit rules here only.
Team standards: https://pinebaatars-stack.pineconegpt1.workers.dev/standards

## 1. Hard rules

- **Max 150 lines per file.** If a file goes over, split it into smaller components, hooks or helpers.
- **One component per file.** The file name matches the component name (`ProductCard.tsx`).
- **Every route folder has its own `_component/` and `_feature/`** (see section 3).
- **No `any`.** No `console.log` in commits (`console.error` is fine).
- **Never commit to `main`.** Every change goes through a PR approved by at least 1 teammate.
- **Design, then plan, then build.** Every teammate uses their AI agent to write a design and a
  build plan before any code (see section 8). No code without a saved design and plan.

## 2. Stack

| Layer        | Tool                                                                 |
| ------------ | -------------------------------------------------------------------- |
| Framework    | Next.js 16 (App Router, `src/`), React 19, TypeScript                |
| UI           | Tailwind CSS v4, shadcn/ui                                           |
| Database     | Supabase (Postgres, Storage, Realtime)                               |
| ORM          | Drizzle ORM + drizzle-kit (migrations)                               |
| Auth         | Clerk. Read `userId` on the server only. Do **not** turn on Supabase Auth. |
| Validation   | zod                                                                  |

Other team services (Hugging Face, Pinecone, n8n, Facebook Graph API, Wire.mn) get one client
file in `src/lib/` only when a feature actually needs them.

## 3. Folder structure

```
src/
  app/
    layout.tsx
    page.tsx               home route: only composes features
    _component/            UI pieces used only by this route
      HeroBanner.tsx
      index.ts             barrel: export { HeroBanner } from './HeroBanner';
    _feature/              page sections with state/data, built from _component pieces
      FeaturedProducts.tsx
      index.ts
    products/              every route folder repeats the same shape
      page.tsx
      _component/
        index.ts
      _feature/
        index.ts
      [id]/
        page.tsx
        _component/
        _feature/
    api/
      products/
        route.ts           server endpoint, one folder per feature
  components/
    ui/                    shadcn/ui primitives shared by every route
  db/
    schema.ts              Drizzle tables
    index.ts               db connection
  lib/
    utils.ts               shared helpers
    <service>.ts           one client per outside service (Supabase Storage, Clerk, etc.)
  types/                   shared TypeScript types
drizzle/                   generated migrations (committed)
drizzle.config.ts
.env.example               list of keys, no values
```

### What goes where

- `page.tsx` only imports features from `./_feature` and lays them out. No logic, no fetching.
- `_feature/` is one self-contained part of a page: state, hooks, data loading, server actions.
  It is built from `_component/` pieces.
- `_component/` is UI only: props in, JSX out. No data fetching, no db, no secrets.
- Every `_component/` and `_feature/` folder has an `index.ts` barrel. Import from the barrel:
  `import { ProductCard } from './_component';`, never from the file directly.
- The `_` prefix makes these private folders, so Next.js never turns them into routes.
- A piece used by only one route lives in that route. Once 2 or more routes use it, move it to the
  nearest shared parent route. If the whole app uses it, move it to `src/components/`.
- Only `src/db/`, `src/lib/`, `src/app/api/` and server actions touch the database or secret keys.

## 4. Database (Drizzle + Supabase)

- Tables live in `src/db/schema.ts`. When it nears 150 lines, split it into `src/db/schema/<table>.ts`
  plus a `src/db/schema/index.ts` barrel.
- `src/db/index.ts` connects with `DATABASE_URL` (Supabase pooler). With `postgres-js` in transaction
  mode, set `prepare: false`.
- To change the schema: edit the schema, run `npx drizzle-kit generate`, commit the migration, then
  run `npx drizzle-kit migrate`. Never change tables by hand in the Supabase dashboard.

## 5. Code rules

- Names say what something is: `posts`, `isLoading`, `savePost()`, not `d`, `flag` or `handle()`.
- Return early instead of nesting `if`s.
- Check every input on the server with zod.
- Wrap calls to outside services in `try/catch`. Never show raw errors to users.
- Type everything. Shared types go in `src/types/`.

## 6. Git and team workflow

- **Everyone has their own branch**, named after them (`<your-name>`), and commits to it freely.
- **Nobody pushes to `main`.** Work reaches `main` only through a PR from your branch.
- A PR needs **at least 1 approval from another teammate** before it can merge. You can't approve
  your own PR.
- **Conflicts:** any teammate can resolve them. Before opening a PR, and whenever `main` changes,
  bring `main` into your branch, fix the conflicts, check the app still runs, then push:
  `git checkout <your-name> && git pull origin main`.
  Keep both sides' changes. If you don't understand the other side, ask the teammate who wrote it.
- Merge PRs with **"Create a merge commit"**, not squash. Squash makes long-lived personal branches
  conflict with `main` again on every PR.
- After your PR merges, keep your branch. Run `git pull origin main` before starting the next task.
- Commit messages follow `type: what changed`, e.g. `feat: add product card`.
  Types: `feat`, `fix`, `refactor`, `docs`, `chore`.
- A PR stays under 300 changed lines and explains what changed and why. UI changes include a screenshot.
- AI agents work only on the current teammate's branch. They never push to `main`, never merge PRs
  and never approve PRs.

## 7. Secrets

- `.env.local` is gitignored. Commit only `.env.example`, with empty values.
- Anything named `NEXT_PUBLIC_*` is visible to everyone. Never put secret keys in one.
- If a key gets pushed, make a new key right away. Deleting the commit is not enough.
- Use one shared team account per service, not personal accounts.

## 8. Designs and plans

- Save every design (spec) in `.claude/designs/YYYY-MM-DD-<topic>-design.md` and every build plan in `.claude/plans/`.
  This replaces any default docs location a tool or skill suggests. Commit them; never gitignore them.

## 9. Before opening a PR

- [ ] The design and plan for this work are saved in `.claude/designs/` and `.claude/plans/`
- [ ] Latest `main` is merged into your branch, with any conflicts fixed
- [ ] `npm run lint` and `npm run build` pass
- [ ] No file is over 150 lines
- [ ] New route folders have `page.tsx`, `_component/index.ts` and `_feature/index.ts`
- [ ] No `any`, no `console.log`, no secrets in the diff

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
