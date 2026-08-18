# Automation setup

## Architecture

1. **Admin (SPA)** — timeline, **Prompt** steps with optional Result key + AI generate (HuggingFace via project-api), **Prepare project** / **Export zip**.
2. **project-api** — copies `templates/{siteTemplateId}/` to `data/projects/{id}/`, writes Cursor inputs under `.cursor/` (`build-rules.md` only when set in Settings → Cursor build, `bundle.json`, `design-system.md`, `structure-{page}.md`). Prompt step images (`{RESULT_KEY}_IMAGES`) are only for AI generate in admin, not exported. Skill: `.cursor/skills/proai-build/`. Images: `public/assets/img/`.
3. **Cursor** — open the prepared project workspace and run Skill `proai-build` to build the site.

## Production build (single `dist/`)

```bash
npm run build
```

- `dist/` — admin SPA
- `dist/api/` — API (`index.js`, `package.json`, `templates/`, `data/projects/`, `.env` copied from repo root)

Node app on host: application root = contents of `dist/api`, startup file = `index.js`. If `dist/api/.env` is present after upload, panel env vars are optional.

Before `npm run build`, keep in repo `.env` at least `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (and `PROJECT_API_SECRET` if used). `VITE_*` lines are used by Vite for the SPA and copied as-is for the API aliases.

## Local dev

```bash
# Terminal 1 — API
cp .env.example .env   # fill Supabase + secrets
npm run api:dev

# Terminal 2 — Admin
npm run dev            # proxies /api → :3001
```

Run migration in Supabase SQL Editor:

`supabase/migrations/001_site_template_id.sql`

## Settings → AI

- HuggingFace API key and model
- Optional `PROJECT_API_SECRET` (same in `.env` as `VITE_PROJECT_API_SECRET`)

## Site types

Set **Site template id** to a folder name under `templates/` (default `webcopy`).
