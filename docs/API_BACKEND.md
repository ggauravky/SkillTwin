# Backend API Reference (`@skilltwin/api`)

Path: `apps/api/` · Entry: `src/server.ts` → `src/app.ts` · Default dev port: `4000` (`PORT=10000` on Render).

---

## 1. Global Middleware Order (`src/app.ts`)

1. `helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })`
2. `cors(...)` (`credentials: true`): allows `!origin`, `WEB_ORIGIN`, `localhost:5173`, `localhost:5174`, **any origin when `NODE_ENV !== "production"`**, and **any `*.vercel.app` subdomain in production**.
3. `POST /api/webhooks/clerk` with `express.raw({ type: "application/json" })` *(mounted BEFORE `express.json`, `clerkAuthMiddleware`, `rateLimit`, and logger so Svix signature verification gets the raw body)*.
4. `express.json({ limit: "5mb" })`
5. `clerkAuthMiddleware` (runs `@clerk/express` `clerkMiddleware` only when `CLERK_SECRET_KEY` is non-empty).
6. Global `rateLimit({ windowMs: 60_000, limit: 120 })`.
7. `pino()` request logger (`method`, `path`).
8. Feature routers & legacy inline routes → 404 handler → 500 `errorHandler` *(currently returns raw `error.message` on 500)*.

### Response Envelope Convention (Inconsistent)
- `auth`, `profile`, `public`: `{ success: boolean, message?, user? | profile? | data? }`.
- Modular domain routers (`resumes`, `jobs`, `gap`, `optimizer`, `readiness`, `simulator`, `projects`, `github`, `latex`): `{ status: "success" | "error", code?, message?, data? }`.
- Legacy inline routes: raw payload or `{ error }`.

---

## 2. Complete HTTP Route Table

### Auth, Profile, Webhook & Public Twin
*(Mounted at both `/api/v1/...` and `/api/...`)*

| Method | Path(s) | Auth | Notes / Cache |
| --- | --- | --- | --- |
| `POST` | `/api/webhooks/clerk` | Svix (`verifyWebhook`) | Raw JSON; `user.created`, `user.updated`, `user.deleted`; invalidates `user:clerk:*` & `public:twin:*`. Before global rate limit. |
| `GET` | `/api/v1/auth/config`, `/api/auth/config` | Public | `{ configured, publishableKey, mode, apiConfigured }` |
| `GET` | `/api/v1/auth/me`, `/api/auth/me` | `requireAuth` | `{ success: true, user: SafeUser }` (cached 300s in middleware) |
| `GET` | `/api/v1/profile`, `/api/profile` | `requireAuth` | Reads DB `SafeUser` |
| `GET` | `/api/v1/profile/check-username/:username`, `/api/profile/check-username/:username` | `requireAuth` | `{ available, message }` |
| `PATCH` | `/api/v1/profile`, `/api/profile` | `requireAuth` | Body: `updateProfileRequestSchema`; enforces uniqueness; invalidates `user:clerk:*` & old/new `public:twin:*` |
| `GET` | `/api/v1/public/twin/:username`, `/api/public/twin/:username` | Public (+ 120/60s limiter) | `X-Cache: HIT\|MISS`; caches `public:twin:<cleanUsername>` (180s) |
| `POST` | `/api/v1/public/twin/:username/match`, `/api/public/twin/:username/match` | Public (+ 120/60s limiter) | Body: `recruiterMatchRequestSchema`; returns `RecruiterMatchResponse` |

### Resume Intelligence (`/api/v1/resumes`)

| Method | Path | Auth | Notes / Cache |
| --- | --- | --- | --- |
| `GET` | `/` | `optionalAuth` | Lists resumes (`req.userId \|\| "default-user"`) |
| `POST` | `/upload` | `optionalAuth` | Multipart `resume` (10 MB, no Multer `fileFilter`; PDF/TXT only, DOCX throws); `201 { resume, matrix, analysis }`; invalidates `workspace:<uid>:` & `public:twin:<username>` |
| `POST` | `/text` | `optionalAuth` | Body `{ text, fileName? }`; `201`; same invalidation |
| `GET` | `/latest` | `optionalAuth` | `X-Cache`; caches `workspace:<scope>:resume:latest` (300s) |
| `GET` | `/:id` | `optionalAuth` | Returns `ResumeExtraction` |
| `DELETE` | `/:id` | `requireAuth` | Deletes + invalidates `workspace:<uid>:` & `public:twin:<username>` |
| `GET` | `/:id/matrix` | `optionalAuth` | `X-Cache`; caches `workspace:<scope>:matrix:<id>` (300s) |
| `GET` | `/:id/analysis` | `optionalAuth` | Returns `GeminiResumeAnalysis` (in-memory only) |

### Job Description Intelligence (`/api/v1/jobs`)

| Method | Path | Auth | Notes / Cache |
| --- | --- | --- | --- |
| `GET` | `/` | `optionalAuth` | Lists jobs (`req.userId \|\| "default-user"`) |
| `POST` | `/upload` | `optionalAuth` | Multipart `job` (10 MB, no Multer `fileFilter`), opt `title`, `company`; `201`; invalidates `workspace:<uid>:job` & `:gap` |
| `POST` | `/text` | `optionalAuth` | Body `{ text, title?, company? }`; `201`; same invalidation |
| `GET` | `/latest` | `optionalAuth` | `X-Cache`; caches `workspace:<scope>:job:latest` (300s) |
| `GET` | `/:id` | `optionalAuth` | Returns `JobExtraction` |
| `DELETE` | `/:id` | `requireAuth` | Deletes + invalidates `workspace:<uid>:job` & `:gap` (note DB `_id` mismatch bug) |
| `GET` | `/:id/analysis` | `optionalAuth` | Returns `JobAnalysis` |

### Gap, Optimizer & Tailoring

| Method | Path | Auth | Notes / Cache |
| --- | --- | --- | --- |
| `POST` | `/api/v1/gap/compare` | `optionalAuth` | Body `{ matrix?, job?, resumeId?, jobId? }`; caches `workspace:<scope>:gap:latest` (300s) |
| `GET` | `/api/v1/gap/latest` | `optionalAuth` | `X-Cache`; caches `workspace:<scope>:gap:latest` (300s) |
| `GET` | `/api/v1/gap/:id` | `optionalAuth` | Lookup in global in-memory `Map` |
| `POST` | `/api/v1/optimizer/optimize` | `optionalAuth` | Body `{ resume?, matrix?, job?, gapReport?, resumeId?, jobId? }` |
| `GET` | `/api/v1/optimizer/latest` | `optionalAuth` | Global in-memory latest |
| `GET` | `/api/v1/optimizer/:id` | `optionalAuth` | Global in-memory lookup |
| `POST` | `/api/v1/optimizer/rewrite-resume` | `optionalAuth` | Body `{ resume?, resumeId?, job?, jobId?, instruction? }`; caches `optimizer:rewrite:<sha256>` (3600s Gemini / 1800s fallback) |
| `POST` | `/api/v1/optimizer/tailor` | `optionalAuth` | Deterministic `JobSpecificTailoredResume` |
| `GET` | `/api/v1/optimizer/tailored/latest` | `optionalAuth` | Global in-memory latest |
| `GET` | `/api/v1/optimizer/tailored/:id` | `optionalAuth` | Global in-memory lookup |

### Readiness, Simulator, Projects, GitHub & LaTeX *(ALL currently have NO auth middleware)*

| Method | Path | Notes / Cache |
| --- | --- | --- |
| `POST` | `/api/v1/readiness/evaluate` | Body `{ matrix, resume?, job?, gapReport? }` → `CareerReadinessReport` |
| `GET` | `/api/v1/readiness/latest` | Module-level `let latestReport` |
| `POST` | `/api/v1/simulator/start` | `201 InterviewSessionState` (default 5 questions) |
| `POST` | `/api/v1/simulator/answer` | `200 { session, exchange }` |
| `POST` | `/api/v1/simulator/complete` | `200 InterviewSessionState` |
| `GET` | `/api/v1/simulator/history` | `InterviewHistoryItem[]` |
| `GET` | `/api/v1/simulator/latest` | Latest session |
| `GET` | `/api/v1/simulator/session/:id` | Session by ID |
| `POST` | `/api/v1/projects/recommendations` | Body `{ job?, matrix?, gapReport? }` |
| `GET` | `/api/v1/projects/latest` | Global `latestReport` |
| `POST` | `/api/v1/projects/blueprint` | Body `{ projectId }` |
| `GET` | `/api/v1/projects/blueprint/:projectId` | Cached blueprint in memory Map |
| `GET` | `/api/v1/github/status` | Hardcodes `mode: "demo"`, `scopes: []` |
| `POST` | `/api/v1/github/sync` | Legacy compat; catches all errors returning `200 demoGithubSync` |
| `POST` | `/api/v1/github/connect` | Body `{ username, token?, resume?, matrix? }` → `GithubEvidenceReport` |
| `POST` | `/api/v1/github/compare` | Parses `repositories` but ignores it |
| `GET` | `/api/v1/github/report/latest` | Global `latestReport` |
| `GET` | `/api/v1/github/contributions?username=` | Public contribution calendar (`days`, streaks, `topLanguages`, `recentCommits`). Accepts optional `x-github-token` header; uses GraphQL when token provided, else public GitHub calendar HTML → `github-contributions-api.jogruber.de` mirror → REST fallback (with up to 3-year streak extension). Caches public results at `github:contrib:v3:<user>:public` (**900s**). |
| `GET` | `/api/v1/github/repositories` | Global analyzed repos |
| `GET` | `/api/v1/latex/status` | Reports local `tectonic`/`pdflatex` availability + `freeCloudAvailable: true` |
| `POST` | `/api/v1/latex/compile` | Returns `{ pdfBase64, engineUsed, compileDurationMs }` or raw `application/pdf` (`Accept: application/pdf` or `?download=true`); `422 { log }` on TeX errors; caches `latex:pdf:<sha256>` (3600s real / 60s offline fallback) |
| `POST` | `/api/v1/latex/generate` | Server wrapper around `generateLatexFromResume` |
| `POST` | `/api/v1/latex/budget` | Server wrapper around `calculateResumePageBudget` |

### Health & Legacy Inline Routes (`src/app.ts`)
`GET /health`, `GET /api/v1/demo/twin`, `GET /api/v1/roles`, `GET /api/v1/gap-analysis?roleId=`, `GET /api/v1/roadmap?roleId=`, `GET /api/v1/interviews/demo`, `POST /api/v1/interviews/demo/evaluate`, `GET /api/v1/evolution`, `POST /api/v1/resume` (5 MB PDF-only Multer), `POST /api/v1/analyses`, `GET /api/v1/analyses`, `GET /api/v1/analyses/:id`.

---

## 3. Database (`src/modules/database/*`)

- Driver: native `mongodb` `^7.7.0`, `serverSelectionTimeoutMS: 5000`, `dbName = client.options.dbName || "skilltwin"`.
- `config.ts` overrides Node DNS to `["8.8.8.8", "1.1.1.1"]` for Windows MongoDB Atlas SRV reliability.
- **Fallback**: `InMemoryCollection<T>` (`Map` + strict equality filter + unique-key E11000 check) whenever `MONGODB_URI` is empty or `connect()` throws.
- `ensureIndexes()` swallows errors inside a single `try/catch`.

| Collection | Indexes | Actual Usage |
| --- | --- | --- |
| `users` | `clerkId` unique sparse, `email` unique, `username` unique sparse | **R/W** by `authService` & `publicProfileService` |
| `resumes` | `{ userId: 1, createdAt: -1 }` | **W** by `resumeRepository`, **R** only by `publicProfileService` (`resumeRepository` getters read `Map` only) |
| `skillProfiles` | `userId` unique | **W** by `resumeRepository` (upsert), **R** only by `publicProfileService` |
| `jobAnalyses` | `{ userId: 1, createdAt: -1 }` | **W** by `jobRepository`, never read; `deleteJob` queries wrong `_id` |
| `gapAnalyses` | `{ userId: 1, jobId: 1 }` | **Unused** (`gapRepository` is in-memory only) |
| `resumeOptimizations` | `{ userId: 1, resumeId: 1, jobId: 1 }` | **Unused** (`optimizerRepository` is in-memory only) |

All other repos (`analysis-repository.ts`, `github.repository.ts`, `projects.repository.ts`, `simulator.repository.ts`, `readiness.controller.ts`) are 100% in-memory only.

---

## 4. Redis Cache (`src/modules/cache/redis-cache.service.ts`)

- Client: `ioredis ^6.2.0`. Skipped when `REDIS_URL` is empty or `NODE_ENV === "test"`.
- `rediss://` enables `tls: { rejectUnauthorized: false }`.
- `lazyConnect: true`, `connectTimeout: 3000`, `maxRetriesPerRequest: 1`, `enableOfflineQueue: false`, max 3 reconnect retries.
- Key prefix `"skilltwin:"` on every key. In-memory `Map` capped at `500` entries (FIFO eviction).
- `setJson` writes to both memory and Redis; `getJson` returns `null` on a clean Redis miss without checking `memoryStore`. `delByPrefix` uses `SCAN MATCH <prefix>* COUNT 100`.

---

## 5. AI Services & Fallback Providers

- **Endpoint**: `POST https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}` (`responseMimeType: "application/json"`, `timeoutMs: 30000` default).
- **Model fallback list** (identical in `services/ai/gemini.ts` and `providers/gemini-ai.provider.ts`):
  1. `gemini-flash-lite-latest`
  2. `gemini-3.6-flash`
  3. `gemini-3.5-flash-lite`
  4. `gemini-3.1-flash-lite`
  5. `gemini-flash-latest`
  6. `gemini-3.8-flash`
- **Active callers**: `resumeAnalyzer.ts` (fallback: `deterministicAIProvider`), `jobAnalyzer.ts` (fallback: `DeterministicJobParser`), `optimizer.service.ts:rewriteResumeDraftForJob` (temp `0.2`, timeout `25s`, fallback: deterministic verb/skill-order pass).
- **Unused AI code**: `services/ai/gapInterpreter.ts`, `providers/ai-factory.ts`, `providers/gemini-ai.provider.ts`, `providers/prompts/resume-extraction.prompt.ts`, `modules/job/job-extraction.prompt.ts`.

---

## 6. Key Domain Details

- **`SkillRegistry`**: 58 built-in canonical skills (Languages 15, Frontend 6, Backend 7, Databases 4, Cloud/DevOps 7, Testing 1, Cybersecurity 3, System Design 1, Tools 3, Soft Skills 4, Data 3, AI/ML 4).
- **`SkillNormalizer`**: 5-step lookup: exact canonical (100) → alias (95) → punctuation-cleaned alias (92) → suffix-stripped `js`/`css`/version (90) → `C++`/`C#` regex (95).
- **`documentService`**: max 10 MB, PDF (`pdf-parse`) + TXT (UTF-8), **DOCX throws `DOCX_NOT_IMPLEMENTED`**, min 30 normalized chars (`INSUFFICIENT_TEXT`).
- **`latexService`**: sanitizes empty environments, stray `\\`, `\small`, plain-text `\href`, injects `inputenc`/`fontenc`. Runs `tectonic`/`pdflatex` (`["-interaction=nonstopmode", "-output-directory", tmpDir, texFile]`, 15s timeout) → `latexonline.cc` ustar `.tar` upload (20s timeout) → `422` on TeX syntax error or offline `%PDF-1.4` fallback.
- **`githubService`**:
  - `fetchRepositories`: fetches up to 15 recently updated repos from GitHub REST API (`User-Agent: SkillTwin-Verification-Engine/1.0`); does not inspect repo trees, dependencies, or test files yet.
  - `fetchContributionActivity`: builds a 52-week contribution heatmap, active days, current/longest streaks (walking back up to 3 prior calendar years if day 0 is active), top languages, and up to 8 recent commits. Uses GitHub GraphQL when a token is passed (`x-github-token` or `GITHUB_TOKEN`), otherwise GitHub's public contributions HTML → `github-contributions-api.jogruber.de` JSON mirror → REST events/commits fallback. Caches unauthenticated results in Redis under `github:contrib:v3:<username>:public` (900s).

---

## 7. Test Suite Summary (`apps/api`)

19 Vitest files, **162 `it`/`test` blocks** (`vitest.config.ts`: `testTimeout: 60000`, `hookTimeout: 60000`):
`app.test.ts` (13), `auth.test.ts` (7), `redis-cache.test.ts` (3), `database.test.ts` (3), `document.service.test.ts` (6), `gap-engine.test.ts` (16), `github.test.ts` (8), `job-intelligence.test.ts` (9), `job-pipeline-phase4.test.ts` (5), `latex.test.ts` (9), `optimizer-engine.test.ts` (10), `tailoring-engine.test.ts` (10), `projects.test.ts` (4), `public-profile.test.ts` (8), `readiness.test.ts` (10), `resume-intelligence.test.ts` (11), `resume-pipeline-phase2.test.ts` (11), `simulator.test.ts` (6), `skill-normalization.test.ts` (13).
