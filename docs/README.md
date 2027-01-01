# SkillTwin Documentation (LLM & Developer Context Hub)

> **Purpose:** This `docs/` folder is the single self-contained context source for **SkillTwin**. Any LLM or engineer starting work on this repository can read this folder instead of scanning the entire codebase to understand every package, API route, UI component, workflow, design token, and known caveat.
>
> **Last verified against commit:** `07ab957` on `main`.

---

## Reading Guide

Read the file(s) relevant to your task:

| File | What it covers | Read when |
| --- | --- | --- |
| [WORKFLOW_ARCHITECTURE.svg](./WORKFLOW_ARCHITECTURE.svg) | **Visual system map** — all connected pages, client/Redis caches, API routes, contracts & external services in one diagram | Quick big-picture orientation |
| [README.md](./README.md) | Product philosophy, monorepo map, tech stack, scripts, env vars, CI/CD, engineering rules | Always (start here) |
| [ARCHITECTURE_AND_WORKFLOWS.md](./ARCHITECTURE_AND_WORKFLOWS.md) | Layered architecture + end-to-end traces of every user & system workflow (with Mermaid diagram) | Tracing data flow, adding features, refactoring |
| [CONTRACTS.md](./CONTRACTS.md) | `@skilltwin/contracts` Zod schemas, TS types, legacy overlaps, and all 5 pure domain engines | Touching schemas, scoring, LaTeX gen, or API payloads |
| [API_BACKEND.md](./API_BACKEND.md) | `@skilltwin/api` middleware order, complete HTTP route table, Clerk auth, MongoDB, Redis, AI providers, pipelines, tests | Backend routes, auth, DB, caching, AI, LaTeX compile |
| [WEB_FRONTEND.md](./WEB_FRONTEND.md) | `@skilltwin/web` routing, state/contexts, `workspaceCache`, API client table, `resumeDraft.ts`, all 34 components, tests | Frontend features, routing, state, API calls |
| [UI_DESIGN_SYSTEM.md](./UI_DESIGN_SYSTEM.md) | Light/dark CSS tokens, Tailwind config, typography/shadows/motion, utility classes, styling inconsistencies, a11y gaps | **Any UI/UX or CSS update** |
| [KNOWN_ISSUES_AND_DEBT.md](./KNOWN_ISSUES_AND_DEBT.md) | Verified bugs, auth/isolation gaps, hardcoded fallbacks, stale configs, dead code | Before debugging, auditing, or refactoring |
| [CLERK_SETUP.md](./CLERK_SETUP.md) | Existing Clerk setup guide (keys, social logins, MongoDB linking, webhook) | Configuring Clerk auth |

---

## 1. Product Philosophy & Core Rules

SkillTwin is an **evidence-based AI Developer Career Twin**. It connects resume claims, target job descriptions, GitHub repository metadata, interview readiness, and ATS-oriented LaTeX resume generation inside one workspace.

Engineering rules from `.github/copilot-instructions.md`:
- Use **strict TypeScript** and **shared Zod contracts** (`@skilltwin/contracts`) at API boundaries.
- Keep integrations behind adapters; do not put GitHub, resume parsing, or AI-provider logic directly in route handlers.
- **Distinguish claimed skills from demonstrated skills**; explain assessments with traceable evidence.
- **Never fabricate** repositories, skills, achievements, scores, or evidence (note: several legacy/fallback paths currently violate this rule — see [KNOWN_ISSUES_AND_DEBT.md](./KNOWN_ISSUES_AND_DEBT.md)).
- Treat confidence values as estimates based on available evidence.
- Do not expose OAuth tokens or personal data in browser state or logs.
- Preserve loading, empty, partial-data, and error states.
- Prefer small, tested, composable changes over generated boilerplate.

---

## 2. Monorepo Layout

```text
SkillTwin/
├── apps/
│   ├── api/                 # @skilltwin/api — Express 4 + TS backend (dev port 4000)
│   └── web/                 # @skilltwin/web — React 18 + Vite 6 + Tailwind 3 SPA (dev port 5173)
├── packages/
│   └── contracts/           # @skilltwin/contracts — shared Zod schemas, TS types & pure domain engines
├── docs/                    # Complete LLM/developer context (this folder)
├── .github/
│   ├── copilot-instructions.md
│   ├── workflows/ci.yml     # CI: typecheck, lint, test, build (Node 22, pnpm 9.15.4)
│   └── agents/              # 6 short Copilot persona prompts (no runtime integration)
├── .env.example             # Unified root env template
├── package.json             # Root workspace scripts (uses npx --yes pnpm@9.15.4)
├── pnpm-workspace.yaml      # workspaces: apps/*, packages/*
├── render.yaml              # Render deployment blueprint for @skilltwin/api
└── vercel.json              # Vercel SPA build & rewrite config for @skilltwin/web
```

### Workspace Dependency Graph

`@skilltwin/api` and `@skilltwin/web` both depend on `@skilltwin/contracts` via `"workspace:*"`.
`@skilltwin/contracts` **must be built first** (`dist/`) before running `typecheck`, `lint`, or building `api` / `web`.

### Tech Stack & Test Counts

| Package | Runtime Stack | Tests (Vitest) |
| --- | --- | --- |
| `@skilltwin/contracts` | TypeScript `5.7.2`, Zod `3.24.1`, NodeNext ESM | 6 files, 24 tests |
| `@skilltwin/api` | Node 22+, Express `4.21.2` (`@types/express` `^5.0.0`), `@clerk/express` `2.1.112`, `mongodb` `7.7.0`, `ioredis` `6.2.0`, `multer` `2.0.2`, `pdf-parse` `1.1.1`, `pino` `9.6.0`, `helmet` `8.0.0`, `cors` `2.8.5`, `express-rate-limit` `7.5.0`, `zod` `3.24.1`, `dotenv` `16.4.7`, `tsx` | 19 files, 162 `it`/`test` blocks |
| `@skilltwin/web` | React `18.3.1`, Vite `6.0.7`, Tailwind CSS `3.4.17`, `@clerk/react` `6.22.4`, `motion` `15.0.3`, `lucide-react` `1.51.0`, Testing Library + `jsdom` `30.1.1` | 7 files, 42 tests |

> **Note:** Test counts above are static counts from reading test files on `main` at commit `07ab957`.

---

## 3. Root Commands & CI/CD

### Root `package.json` Scripts
- `npm run dev` — runs `@skilltwin/api` (`tsx watch src/server.ts`) and `@skilltwin/web` (`vite`) in parallel via `pnpm@9.15.4`.
- `npm run build` — builds `contracts` → `api` → `web`.
- `npm run build:api` / `npm run build:web` — builds `contracts` + target app.
- `npm run start:api` — `node apps/api/dist/server.js`.
- `npm run typecheck` — builds `contracts`, runs `tsc --noEmit` recursively.
- `npm run lint` — builds `contracts`, runs `tsc --noEmit` recursively (no ESLint/Prettier configured).
- `npm run test` — runs `vitest run` recursively.

### CI (`.github/workflows/ci.yml`)
Triggers on `push` to `main` and all `pull_request` events (`ubuntu-latest`, Node `22`, `pnpm 9.15.4`):
1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck`
3. `pnpm lint`
4. `pnpm test`
5. `pnpm build`

### Deployment
- **Backend — Render (`render.yaml`)**: Node web service `skilltwin-api` (plan `free`, region `oregon`, `PORT=10000`, `healthCheckPath: /health`, `autoDeploy: true`). Build installs frozen lockfile, builds `@skilltwin/contracts` and `@skilltwin/api`. Start: `node apps/api/dist/server.js`.
- **Frontend — Vercel (`vercel.json` and `apps/web/vercel.json`)**: Build `pnpm --filter @skilltwin/contracts build && pnpm --filter @skilltwin/web build`, output `apps/web/dist`, rewrite `/(.*) -> /index.html`.

---

## 4. Environment Variables

### Backend load order (`apps/api/src/config.ts`)
1. `apps/api/.env`
2. `process.cwd()/.env`
3. `<repo-root>/.env`

Blank values for managed keys are stripped between loads so higher-priority empty entries do not block root `.env`.
Aliases: `GEMINI_APIKEY → GEMINI_API_KEY`, `PORT → API_PORT`, `VITE_CLERK_PUBLISHABLE_KEY → CLERK_PUBLISHABLE_KEY`.

| Variable | Side | Default / Behavior |
| --- | --- | --- |
| `NODE_ENV` | API | `"development"` (`development \| test \| production`) |
| `API_PORT` / `PORT` | API | `4000` (`10000` on Render) |
| `API_BASE_URL` | API | `http://localhost:4000` (sanitizes `%20`/whitespace to `-`, trims trailing `/`) |
| `WEB_ORIGIN` | API | `http://localhost:5173` (allowed CORS origin) |
| `MONGODB_URI` | API | `""` → falls back to in-memory collections |
| `REDIS_URL` | API | `""` → falls back to in-memory TTL map (`rediss://` enables TLS) |
| `GEMINI_API_KEY` | API | `""` → deterministic local fallbacks |
| `CLERK_PUBLISHABLE_KEY` | API | `""` (falls back to `VITE_CLERK_PUBLISHABLE_KEY`) |
| `CLERK_SECRET_KEY` | API | `""` (when empty, `clerkAuthMiddleware` is a no-op) |
| `CLERK_WEBHOOK_SIGNING_SECRET` | API | `""` (Svix verification for `POST /api/webhooks/clerk`) |
| `VITE_API_URL` | Web | Production API base URL. In local Vite dev (`localhost`/`127.0.0.1`), defaults to `VITE_LOCAL_API_URL` / `http://localhost:4000` unless `VITE_USE_REMOTE_API=true`. |
| `VITE_LOCAL_API_URL` | Web | Optional override for local dev API URL (default `http://localhost:4000`). |
| `VITE_USE_REMOTE_API` | Web | Set `"true"` to force Vite dev mode to hit `VITE_API_URL` instead of local API. |
| `VITE_CLERK_PUBLISHABLE_KEY` | Web | Vite also checks `CLERK_PUBLISHABLE_KEY` in `apps/web` and root env; if still missing at runtime, fetches `GET /api/v1/auth/config` |

> **Drift warning:** `apps/api/.env.example` is outdated and lists unused legacy variables (`JWT_SECRET`, `COOKIE_SECRET`, `SMTP_*`, `EMAIL_FROM`, `GOOGLE_*`, `GITHUB_*`, `LINKEDIN_*`) while omitting Clerk and Redis keys. Trust root `.env.example` and `apps/api/src/config.ts`.

---

## 5. `.github/agents/*.md` Persona Files

Six 3-line markdown prompt files exist under `.github/agents/` with no YAML frontmatter and no runtime wiring:
`gap-detective.md`, `github-analyst.md`, `interview-coach.md`, `resume-analyst.md`, `roadmap-architect.md`, `skill-extractor.md`. They reflect product principles (evidence grounding, treating scores as estimates, marking resume items as claimed evidence, only analyzing authorized GitHub repos).

---

## 6. Glossary

- **Claimed vs Demonstrated**: Skills listed in a resume skills section are `ClaimedOnly`. Skills backed by project/experience bullets or GitHub repo signals and sufficient confidence (`>= 50` in `ConfidenceEvaluator`) are `Demonstrated`.
- **Canonical Skill**: Normalized name from `SkillRegistry` (58 built-in definitions across 12 category groups) so aliases like `ReactJS` / `React.js` collapse to `React`.
- **Public Twin Dossier**: Shareable public developer profile at `/@username` (also `/p/username`, `/twin/username`) with an interactive Recruiter JD Matcher.
- **Visual Resume Editor / LaTeX Studio**: `/latex-studio` — dual-mode editor combining structured form fields, AI rewrite (`POST /api/v1/optimizer/rewrite-resume`), raw LaTeX source, 1-page budget estimation, and PDF compilation.
