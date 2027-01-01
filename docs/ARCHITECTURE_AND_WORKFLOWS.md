# System Architecture & End-to-End Workflows

This document traces how `@skilltwin/web`, `@skilltwin/api`, and `@skilltwin/contracts` fit together and how every product workflow executes end to end.

---

## 1. High-Level Architecture

> **Visual Map:** Open [WORKFLOW_ARCHITECTURE.svg](./WORKFLOW_ARCHITECTURE.svg) for the full one-glance SVG map of all connected pages, client/server caches, API pipelines, contracts, and external services.

![SkillTwin Complete Architecture & Workflow Map](./WORKFLOW_ARCHITECTURE.svg)

```mermaid
flowchart LR
    User["Browser User / Recruiter"]
    Web["@skilltwin/web (React 18 + Vite)"]
    Clerk["Clerk Auth (JWT + SSO + Webhooks)"]
    API["@skilltwin/api (Express 4)"]
    Contracts["@skilltwin/contracts (Zod + Engines)"]
    Mongo["MongoDB (or InMemoryCollection)"]
    Redis["Redis / Upstash (or Memory Map)"]
    Gemini["Gemini REST API"]
    GitHub["GitHub REST API"]
    LaTeX["tectonic / pdflatex / latexonline.cc"]

    User --> Web
    Web <--> Clerk
    Web -->|"REST + Bearer JWT (partial coverage)"| API
    Web --> Contracts
    API --> Contracts
    API <--> Clerk
    API <--> Mongo
    API <--> Redis
    API --> Gemini
    API --> GitHub
    API --> LaTeX
```

### Coexisting Backend Layers (`apps/api/src/`)

It is important to recognize four coexisting layers inside `apps/api/src/`:

1. **Active modular v1 domain layer (`src/modules/*`)** — 15 modules powering the real workspace (`auth`, `cache`, `database`, `document`, `skills`, `resume`, `job`, `gap`, `optimizer`, `readiness`, `simulator`, `projects`, `github`, `latex`, `public-profile`).
2. **Active AI service layer (`src/services/ai/*`)** — centralized `GeminiService` (with 6-model fallback chain and 30s timeout), `ResumeAnalyzer`, `JobAnalyzer`, and unused `GapInterpreter`.
3. **Legacy/intermediate provider layer (`src/providers/*`)** — `deterministicAIProvider` and `AIResumeExtraction` are **actively imported** by `services/ai/resumeAnalyzer.ts` and `modules/skills/skill-matrix.service.ts`. `ai-factory.ts`, `gemini-ai.provider.ts`, and `prompts/resume-extraction.prompt.ts` are unused.
4. **Legacy top-level demo files (`src/*.ts`)** — `demo-twin.ts`, `roles.ts`, `interview.ts`, `evolution.ts`, `resume.ts`, `github.ts`, `ai.ts`, `analysis-repository.ts`. Mounted in `app.ts` under `/api/v1/demo/twin`, `/api/v1/roles`, `/api/v1/gap-analysis`, `/api/v1/roadmap`, `/api/v1/interviews/demo`, `/api/v1/evolution`, `/api/v1/resume`, `/api/v1/analyses` (and `/api/v1/github/{status,sync}` re-uses `github.ts`). The modern frontend does **not** use these legacy routes.

---

## 2. Core Workflows

### A. Authentication, Session Sync & Account Linking
1. **Bootstrap (`apps/web/src/main.tsx` + `ClerkRuntimeContext.tsx`)**:
   - Reads build-time `VITE_CLERK_PUBLISHABLE_KEY` (with `vite.config.ts` fallback to `CLERK_PUBLISHABLE_KEY` from root or `apps/web`).
   - If missing at runtime, fetches `GET /api/v1/auth/config` (6s `AbortController` timeout).
   - Mounts `<ClerkProvider>` with dynamic light/dark `appearance` and clean History API `routerPush`/`routerReplace` dispatching `skilltwin:navigate`.
2. **Stale-while-revalidate startup (`App.tsx`)**:
   - Loads `localStorage["skilltwin_workspace_cache_v1"]` synchronously.
   - Only shows the full-screen `"Verifying session..."` spinner when Clerk is configured/resolving and no cached `currentUser` exists.
   - Registers `useAuth().getToken()` into `apps/web/src/api/client.ts`.
3. **Backend verification (`apps/api/src/modules/auth/auth.middleware.ts`)**:
   - `clerkAuthMiddleware` runs `@clerk/express` `clerkMiddleware` globally (skipped when `CLERK_SECRET_KEY` is empty).
   - `requireAuth` checks `getAuth(req)?.userId`, resolves `SafeUser` via cache key `user:clerk:<clerkId>` (300s) → MongoDB `users.findOne({ clerkId })` → fallback `clerkClient.users.getUser(clerkId)` → `authService.syncClerkUser(...)`.
   - `syncClerkUser` links an existing MongoDB user by **verified email** (preserving `_id`, resumes, skill matrices, and `@username`) or creates `usr-<uuid>` with a unique handle.
   - Optional Svix webhook `POST /api/webhooks/clerk` handles `user.created`, `user.updated`, and `user.deleted` (raw JSON body mounted *before* `express.json()` and global rate limiter).
4. **Post-auth data hydration (`App.tsx:loadUserData`)**:
   - Distinguishes fresh sign-in (`workspaceSyncing` → renders Dashboard skeleton) from browser refresh with cached session (`backgroundSyncing` → silent AJAX rehydration without flashing a blocking skeleton).
   - Also displays a smooth `"Preparing your SkillTwin workspace"` transition screen (`workspace-auth-loading`) while finalizing sign-in.
   - Fetches `GET /api/v1/resumes/latest`, `GET /api/v1/resumes/:id/matrix`, `GET /api/v1/jobs/latest`, and `GET /api/v1/gap/latest`.
   - Does **not** refetch optimization, tailored resume, readiness, interview history, project recommendations, or GitHub evidence on login/reload (those rely on `workspaceCache`).

---

### B. Resume Ingestion & Skill Matrix Generation
1. User uploads a PDF/DOCX/TXT (or pastes text) in `ResumeUploadView` → `POST /api/v1/resumes/upload` (Multer 10 MB, no `fileFilter`) or `POST /api/v1/resumes/text`.
2. `documentService` validates size/type, parses PDF via `pdf-parse` or TXT as UTF-8 (**DOCX throws `DOCX_NOT_IMPLEMENTED`**), normalizes text via `normalizeDocumentText`, and rejects `< 30` chars (`INSUFFICIENT_TEXT`).
3. `resumeAnalyzer.analyzeResume(normalizedText)` calls `geminiService` (6-model fallback, `geminiResumeAnalysisSchema`); if key missing or request fails, falls back to `deterministicAIProvider.extractResume()`.
4. `resume.service.ts` flattens categorized skills, normalizes them through `skillNormalizer.normalizeSkillList()` (5-step match against 58-skill `SkillRegistry`), validates with `resumeExtractionSchema`, and runs `skillMatrixService.generateMatrix()`.
5. `ConfidenceEvaluator` scores each skill (claim `25`, project `min(35, 20 + bulletMentions*5)`, experience `35`, recency `+5`, ecosystem synergy `+10`, clamped `[isClaimed ? 25 : 15, 98]`) and assigns `Demonstrated` / `WeakEvidence` / `ClaimedOnly` + `Strong` / `Intermediate` / `Beginner` / `Weak`.
6. Persisted to `resumeRepository` in-memory `Map` + written to MongoDB `resumes` and `skillProfiles` (note: getters only read from `Map`, not MongoDB).
7. Controller invalidates `workspace:<userId>:` and `public:twin:<username>` cache prefixes.
8. Web updates `resume` and `matrix`, resets `editedResumeDraft` & `savedLatexState`, and stays on `resume_upload` (shows live preview if file uploaded).

---

### C. Job Description Ingestion & Analysis
1. User pastes JD or uploads PDF/TXT in `JobUploadView` → `POST /api/v1/jobs/upload` or `POST /api/v1/jobs/text`.
2. `documentService` extracts/normalizes text (min 30 chars).
3. `jobAnalyzer.analyzeJob` calls Gemini (`geminiJobAnalysisSchema`) or falls back to `DeterministicJobParser`.
4. `job.service.ts` normalizes & deduplicates `requiredSkills` (takes precedence) and `preferredSkills` via `skillNormalizer`, fills empty keyword categories with default fallback technologies, validates with `jobExtractionSchema` and `jobAnalysisSchema`.
5. Saves job to in-memory `Map` only and analysis to `Map` + MongoDB `jobAnalyses`.
6. Controller invalidates `workspace:<userId>:job` and `workspace:<userId>:gap`.
7. Web navigates to `jd_analysis` (note: `setCurrentScreen("jd_analysis")` without `syncBrowserUrlForScreen`).

---

### D. 5-Tier Gap Analysis & Priority Scoring
1. Triggered from Job Upload/Analysis or navigating to `/gap-analysis` with `matrix` and `job` present.
2. Web calls `POST /api/v1/gap/compare` with `{ matrix, job, resumeId, jobId }`.
3. `GapEngine.compare` classifies each required/preferred skill into `MATCH`, `PARTIAL`, `WEAK_EVIDENCE`, `GAP`, or `OPTIONAL_GAP`.
4. Computes 4-factor Priority Score (`0–100`: Requirement Weight 40 + Proficiency Deficit 30 + Evidence Deficit 15 + Ecosystem Synergy 15) and Alignment Score (Required 80% + Preferred 20%).
5. Stores in in-memory `gapRepository` (no MongoDB write, no `userId` scoping), caches at `workspace:<userScope>:gap:latest` (300s).

---

### E. Resume Optimizer, Job-Specific Tailoring & Visual Draft Merge
1. **Optimizer (`POST /api/v1/optimizer/optimize`)**: Deterministic `ResumeOptimizerEngine` returns bullet rewrites (max 3), poorly represented skills, keyword coverage, project improvements, 5 section recs, section ordering, 2-tier skills layout, JD alignment, truthful directives, and anti-fabrication rules. Stored in in-memory `optimizerRepository`.
2. **Job-Specific Tailoring (`POST /api/v1/optimizer/tailor`)**: Deterministic `JobTailoringEngine` ranks/classifies skills (`core_priority`/`secondary`/`de_emphasized`), re-ranks projects, enhances bullets, proposes pruning admin bullets & legacy skills (`jquery`/`svn`/`grunt`/`bower`/`actionscript`), creates missing-evidence notices, and builds tailored summary + alignment summary. Stored in memory.
3. **Interactive Decisions → Draft (`apps/web/src/lib/resumeDraft.ts`)**:
   - Users accept/reject/custom-edit summary, skills, bullets, and projects inside `JobSpecificResumeView`.
   - Clicking "Open in Visual Editor" invokes `buildEditedResumeDraft(masterResume, tailoredResume, decisions)`, producing a clean standalone `ResumeExtraction` draft passed to `LatexStudioView` via `editedDraft` state in `App.tsx`.
   - Note: the secondary Studio button in `document` preview mode currently bypasses `handleOpenInStudio()` and drops edits.

---

### F. LaTeX Studio & PDF Compilation
1. `LatexStudioView` offers dual-mode editing: **Visual Editor** (structured fields + AI rewrite bar) and **Raw LaTeX Editor** (kept mounted when hidden).
2. `generateLatexFromResume()` and `calculateResumePageBudget()` run **client-side** from `@skilltwin/contracts` (the API also exposes `/api/v1/latex/generate` and `/api/v1/latex/budget`).
3. **AI Rewrite**: User gives an optional instruction → `POST /api/v1/optimizer/rewrite-resume` → cached by SHA-256 (`optimizer:rewrite:<sha256>`, 3600s Gemini / 1800s fallback). Gemini only reorders existing `skillsClaimed` and tightens phrasing without fabricating skills.
4. **Auto-compile**: Mount and 950ms debounced edits call `POST /api/v1/latex/compile` (`latex:pdf:<sha256>`, 3600s real / 60s offline fallback):
   - Runs `sanitizeTexSource()` (strips empty lists, fixes `\\` spacing, injects `inputenc`/`fontenc`).
   - Engine 1: Local `tectonic` or `pdflatex` via `execFile` in `os.tmpdir()` (15s timeout).
   - Engine 2: `POST https://latexonline.cc/data?target=main.tex&command=...` with in-memory POSIX ustar `.tar` archive (20s timeout; avoids HTTP 414).
   - Errors: TeX compiler logs surface as HTTP `422` (`{ log }`). Network/offline failures return a hand-crafted single-page `%PDF-1.4` fallback buffer.
5. Client converts `pdfBase64` → Blob URL → renders inside `<iframe>` with zoom controls and PDF/`.tex` downloads.
   - **Critical bug:** See [KNOWN_ISSUES_AND_DEBT.md](./KNOWN_ISSUES_AND_DEBT.md) regarding the `editedDraft` sync `useEffect` wiping `pdfBlobUrl` on every keystroke.

---

### G. Career Readiness, Interview Simulator & Project Recommendations
All three delegate core logic to pure engines in `@skilltwin/contracts` and include **local client-side fallbacks inside `App.tsx`** if API calls fail:
- **Career Readiness (`POST /api/v1/readiness/evaluate`)**: Computes `computeCareerReadiness` (`score`, `rating`, `skillCoverage`, `strongestAreas`, `weakestAreas`, `topJobGaps`, `evidenceStrength`, `nextBestActions`). `DashboardView` also computes it locally via `useMemo` when no external report exists.
- **Interview Simulator (`POST /api/v1/simulator/{start,answer,complete}`)**: Generates 2–5 grounded questions (clamped despite schema max 10), evaluates each answer across 4 0–100 dimensions via keyword/token heuristics, produces final report (`Strong Hire` .. `Needs More Evidence`). Server falls back to `"Alex Morgan"` fixture data if resume/job aren't in memory.
- **Project Recommendations (`POST /api/v1/projects/{recommendations,blueprint}`)**: Returns 3 flagship project templates with dynamic gap targeting + blueprint modal (API endpoints, DB schema, 4 code templates, checklist, resume bullets).

---

### H. GitHub Evidence Corroboration & Contribution Activity Heatmap
**1. Evidence corroboration (`EvidencePageView`):**
1. User enters GitHub username (+ optional PAT kept only in React state, never persisted) → `POST /api/v1/github/connect`.
2. `GithubService.fetchRepositories` calls `GET https://api.github.com/users/{username}/repos?sort=updated&per_page=15` (no file-tree, dependency, test-file, or language-bytes inspection — those metadata fields are currently hardcoded/minimal).
3. `compareGithubEvidence` from `@skilltwin/contracts` matches resume skills against repos → emits `VERIFIED`, `DISCREPANCY` (non-accusatory wording), or `GITHUB_ONLY`.
4. Stores single global `latestReport` in memory (no `userId` scoping).

**2. Live 52-week contribution activity (`GitHubContributionsCard` on `DashboardView`):**
1. Reads `localStorage["skilltwin_github_contrib_cache_v1"]` immediately (max 5 profiles; **2 min fresh**, **6 hr stale** window) — shows cached heatmap immediately and refreshes silently in the background via AJAX if stale.
2. Calls `GET /api/v1/github/contributions?username=<user>` (optional `x-github-token` header).
3. Backend checks Redis key `github:contrib:v3:<user>:public` (**900s**) for unauthenticated calls.
4. Fetches GraphQL `contributionsCollection` (when token provided), OR public GitHub calendar HTML (`github.com/users/:u/contributions`) → `github-contributions-api.jogruber.de` mirror → REST events/commits fallback, plus up to 3 prior calendar years when day 0 is active so multi-year streaks remain accurate.

---

### I. Public Verified Twin Profile (`/@username`) & Recruiter JD Matcher
1. Anyone opens `/@username` (or `/p/username`, `/twin/username`) — unauthenticated public route.
2. `GET /api/v1/public/twin/:username` checks cache `public:twin:<cleanUsername>` (180s, sets `X-Cache: HIT|MISS`).
3. Service queries MongoDB `users`, latest `resumes`, `skillProfiles`, and global `githubService.getLatestReport()`, checks `publicSettings.isPublic !== false`, builds `PublicTwinProfile` DTO (with several hardcoded fallback metrics — see [KNOWN_ISSUES_AND_DEBT.md](./KNOWN_ISSUES_AND_DEBT.md)).
4. Recruiter pastes a JD (or picks a sample preset) → `POST /api/v1/public/twin/:username/match` → parses with `DeterministicJobParser` + `skillNormalizer`, compares against profile skills, returns `matchPercentage`, `matchLevel`, `matchingSkills`, `missingSkills`, and `strengths`.

---

## 3. Caching & Invalidation Summary

Two independent caching layers exist:
1. **Frontend `localStorage` (`apps/web/src/lib/workspaceCache.ts`)**:
   - `skilltwin_workspace_cache_v1` (7-day TTL, version `1`, scoped by `clerkId`) — persists user + all workspace artifacts including `githubContributions`, **except** `githubToken`. Cleared on sign-out, user switch (partially — see known issues), or Reset.
   - `skilltwin_github_contrib_cache_v1` (2 min fresh, 6 hr max stale, max 5 profiles) — enables instant GitHub heatmap rendering with silent background AJAX refresh. Cleared with `clearWorkspaceSnapshot()`.
   - `skilltwin_theme` (no TTL) — `"light"` or `"dark"`.
2. **Backend Redis / In-Memory TTL (`apps/api/src/modules/cache/redis-cache.service.ts`)**:
   - Key prefix `"skilltwin:"`. In-memory fallback capped at 500 entries (FIFO).
   - Keys: `user:clerk:<id>` (300s), `public:twin:<username>` (180s), `workspace:<scope>:resume:latest` (300s), `workspace:<scope>:matrix:<id>` (300s), `workspace:<scope>:job:latest` (300s), `workspace:<scope>:gap:latest` (300s), `optimizer:rewrite:<sha256>` (3600s/1800s), `latex:pdf:<sha256>` (3600s/60s), `github:contrib:v3:<username>:public` (900s).
