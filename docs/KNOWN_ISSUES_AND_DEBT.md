# Known Issues, Security Gaps & Technical Debt

Verified during the read-only audit of commit `07ab957` on `main` (building on earlier full audit of `5323c93`). Use this list to avoid hidden traps and prioritize fixes accurately.

---

## 1. Critical / Functional Bugs

### Frontend (`apps/web`)
1. **React Rules of Hooks violation (`DashboardView.tsx:78–317`)** — `if (isLoading && !matrix)` and `if (!matrix)` early returns execute *before* `useMemo(...)` at line 317. Crashes React when `isLoading` or `matrix` transitions between empty/loading and populated states.
2. **LaTeX Visual Editor PDF wipeout loop (`LatexStudioView.tsx:206–224` + `App.tsx`)** — When `editedDraft` is non-null, typing calls `onDraftChange` → updates `editedDraft` prop → `useEffect` sees `|| editedDraft` truthy → regenerates `texCode` and calls `setPdfBlobUrl(null)` on every keystroke.
3. **Projects bullets textarea blocks trailing newlines (`LatexStudioView.tsx`)** — `onChange` runs `.split("\n").map(l => l.trim()).filter(Boolean)`, stripping new empty lines immediately.
4. **Incomplete user-switch cache reset (`App.tsx`)** — Signing into a different Clerk user clears only a subset of workspace states (leaves `editedResumeDraft`, `savedLatexState`, `interviewSession`, `interviewHistory`, `projectRecommendations`, `activeBlueprint`, `githubReport`, `analyzedRepositories`, `githubUsername`, `githubToken` intact).
5. **Interview simulator auto-stages last feedback (`InterviewSimulatorView.tsx`)** — `useEffect` sets `stagedExchange = latestExchange` whenever `latestExchange?.id` changes, showing the previous answer's feedback on reload/history load instead of the active question.
6. **Document-mode Studio button drops tailoring edits (`JobSpecificResumeView.tsx`)** — Calls `onNavigate("latex_studio")` instead of `handleOpenInStudio()`.
7. **Optimizer UI bugs (`ResumeOptimizerView.tsx`)** — Checks hardcoded `acceptedIds.has("sec-summary")` and displays `highlightCounts.RELEVANT` on the `RECOMMENDED` filter button.
8. **URL hash regression & drift (`App.tsx`)** — `handleStartNewInterview` writes `window.location.hash = "#/interview-simulator"` instead of `syncBrowserUrlForScreen`. Upload/gap/optimize/tailor handlers call `setCurrentScreen()` without syncing browser URL. `/sign-in` and `/sign-up` fall back to `landing`.
9. **`apiError` silently dropped** — Only passed to `ResumeUploadView` and `JobUploadView`; never rendered in `GapAnalysisView`, `InterviewSimulatorView`, `ProjectRecommendationsView`, or `EvidencePageView`.
10. **Job Analysis omits `cybersecurity` keyword card (`JobAnalysisView.tsx`)** — Counted in `totalKeywordsCount` KPI but missing from the keyword grid.

### Backend (`apps/api`) & Contracts (`packages/contracts`)
11. **`escapeLatex` double-escapes backslash braces (`packages/contracts/src/latex-resume.ts`)** — Replaces `\` with `\textbackslash{}`, then immediately escapes `{}` into `\textbackslash\{\}`.
12. **`jobRepository.deleteJob` MongoDB `_id` mismatch (`apps/api/src/modules/job/`)** — `saveAnalysis` inserts `_id: analysis.id` (`analysis-${jobId}`), while `deleteJob` deletes `{ _id: id, userId }`, so the MongoDB doc is never deleted.
13. **MongoDB write-only / unused collections** — `resumeRepository` & `jobRepository` never read from MongoDB (restarts wipe API lookups). `deleteResume` & `deleteJob` don't `await` Mongo `deleteOne` or clear `globalLatest*Id`. `gapAnalyses` and `resumeOptimizations` collections are indexed but never used.
14. **Tailoring confidence scale bug (`tailoring.engine.ts:213`)** — Checks `item.confidence < 0.6` on a `0–100` scale.
15. **`public-profile.service.ts` wrong repo field names** — Reads `stargazersCount`, `testingEvidence?.detected`, `dockerEvidence?.detected`, `totalLinesOfCode` instead of `AnalyzedRepository`'s `starsCount`, `testing.detected`, `docker.detected`.
16. **`deterministic-job.parser.ts` edge cases** — `minYears || 3` turns `0` into `3`; `\b(?:...)\b` fails to match `C++`/`C#`.
17. **`resumeAnalyzer.ts` fallback duplicates** — Copies `cloudDevOps` into both `cloudTechnologies` and `devopsTechnologies`, which `toAIResumeExtraction` concatenates back with duplicates.
18. **`redis-cache.service.ts` asymmetric fallback** — `setJson` writes to both memory & Redis, but `getJson` returns `null` on a clean Redis miss without checking memory; `rediss://` uses `tls: { rejectUnauthorized: false }`.

---

## 2. Security & Multi-User Isolation Gaps

1. **Missing auth middleware on 5 API modules** — `/api/v1/readiness`, `/api/v1/simulator`, `/api/v1/projects`, `/api/v1/github`, and `/api/v1/latex` (including `POST /compile`, which invokes local `tectonic`/`pdflatex` if installed without `-no-shell-escape`) have zero auth middleware and store **global singletons** shared across all users.
2. **24+ web API calls omit auth headers (`apps/web/src/api/client.ts`)** — `optimizeResume`, `tailorResume`, `evaluateReadiness`, all `simulator/*`, `projects/*`, `github/*`, `latex/*` omit Bearer token & `credentials: "include"`; `rewriteResumeDraft` sends Bearer without `credentials`.
3. **Unauthenticated `optionalAuth` cross-user leakage** — `gapRepository` and `optimizerRepository` have no `userId` scoping. When `req.userId` is undefined on `resumes`/`jobs`, ownership checks are skipped and global latest IDs are returned. `public-profile.service.ts` reads the global `githubService.getLatestReport()`.
4. **`errorHandler` exposes `error.message`** on HTTP 500 responses even in production (`apps/api/src/app.ts`).
5. **Permissive production CORS (`apps/api/src/app.ts`)** — Allows any `*.vercel.app` subdomain with `credentials: true`.
6. **Public webhook mounted before global rate limiter** (`POST /api/webhooks/clerk` has Svix verification, no rate limit).
7. **`matchRecruiterJd` privacy bypass risk** — Re-queries MongoDB `users.findOne({ username: cleanUsername })` without the case-insensitive/`_id` fallback used by `getPublicProfileByUsername`, potentially bypassing `allowRecruiterJdMatch === false`.
8. **Unencoded URL path parameters** in `apps/web/src/api/client.ts` (`getResume`, `getJob`, `getJobAnalysis`, `getGapReport`, `getOptimizationReport`).
9. **No `Content-Type` guard on `response.json()`** in `api/client.ts` (HTML 502 responses throw `SyntaxError`) and unchecked `navigator.clipboard.writeText(...)` calls.

---

## 3. Hardcoded / Placeholder Fallbacks (Contradict Zero-Fabrication Goal)

- `LatexStudioView.tsx`: pre-loads `DEFAULT_STUDIO_RESUME` ("Alex Rivera", Linear Technologies, UC Berkeley) when no resume/draft exists.
- `ResumeOptimizerView.tsx`: fallback `"CloudCart Architecture"`, `"Engineering Systems"`, `"Accredited University"`.
- `JobSpecificResumeView.tsx`: fallback master skills (`JavaScript ... jQuery, SVN`).
- `PublicTwinView.tsx` & `public-profile.service.ts`: fallback `readinessScore: 88`, `totalLinesOfCode: 28500` (`28000` in web), `commits: 34`, `loc: 4500`, 6 fake GitHub-verified skills, 2 fake projects, `TS 54%/JS 22%/Python 14%/SQL 10%`, and marks resume-only skills with `confidence >= 70` as `verifiedByGithub: true`.
- `public-profile.service.ts:matchRecruiterJd`: clamps scores (`>95 → 95`, `<35 && matches>0 → 55`).
- `tailoring.engine.ts`: fabricates `tailoredScore = Math.min(Math.round(baselineScore + 24), 96)`.
- `simulator.service.ts`: falls back to `"Alex Morgan"` / `"DevPlatform SaaS"` / `"Acme Cloud Technologies"`.
- `job.service.ts`: injects default skills (`TypeScript/JavaScript`, `React/Node.js`, `PostgreSQL`, `Git`, `Docker`, `Agile / Scrum`, `Code Reviews`) when categories are empty.
- `latex-resume.ts`: inserts placeholder skills and `"University of Technology"` (`2018 -- 2022`) when empty.
- `github.service.ts`: returns hardcoded `structure: { hasSrc: true, hasTests: false, hasDocs: false }`, `dependencies: []`, `activityLevel: "Active"` without scanning repo trees; `github.controller.ts` hardcodes `mode: "demo"` in `/status` and returns `200 demoGithubSync` on errors in `/sync`.

---

## 4. Stale Configs, Type Drift & Dead Code

- **Stale `apps/api/.env.example`**: lists removed JWT/SMTP/OAuth vars and omits Clerk + Redis vars.
- **Note on `github.service.ts` contributions source**: The comment on `fetchRepositories` (line 279) states `"strictly no scraping"`, whereas `fetchPublicContributionsCalendar` (lines 113+) fetches GitHub's public contributions HTML page (`github.com/users/:u/contributions`) and falls back to the third-party mirror `github-contributions-api.jogruber.de/v4/:u?y=last` when no token is provided.
- **Resolved UI debt (`07ab957`)**: `text-content-tertiary` occurrences in `EvidencePageView.tsx` are now `0` (refactored to semantic design tokens).
- **Cookie Policy (`PolicyPageView.tsx`)**: documents `skilltwin_theme` but omits `skilltwin_workspace_cache_v1` and `skilltwin_github_contrib_cache_v1`.
- **Dependency version mismatch**: `apps/api/package.json` pairs `express ^4.21.2` with `@types/express ^5.0.0`.
- **Dead backend files/imports**: `src/providers/ai-factory.ts`, `src/providers/gemini-ai.provider.ts`, `src/providers/prompts/resume-extraction.prompt.ts`, `src/modules/job/job-extraction.prompt.ts`, `src/services/ai/gapInterpreter.ts` (injected, never called), unused `demoGithubSync`/`githubStatus` imports in `app.ts:14`, unused `customRepos` in `github.controller.ts`.
- **Dead frontend files/exports**: `LoadingState.tsx`, 7 unused modular landing files (`LandingCapabilities.tsx`, `LandingFaq.tsx`, `LandingFooter.tsx`, `LandingHero.tsx`, `LandingPipeline.tsx`, `LandingVerification.tsx`, `landingData.ts`), `NavigationItem` (`types/navigation.ts`), `PolicySection.bullets`, `pdfBase64` state (`LatexStudioView`), and 15 unused `api/client.ts` exports (listed in [WEB_FRONTEND.md](./WEB_FRONTEND.md)).
- **Contracts quirks**: missing TS type aliases for `roleSkillSchema`, `gapResultSchema`, `roadmapItemSchema`, `evolutionChangeSchema`, `evolutionSnapshotSchema`, `githubRepositoryEvidenceSchema`; `auth.ts` duplicates `usernameRegex`; `interview-engine.ts` ignores `customCount > 5` and uses `Math.random()` for IDs; `project-recommendations-engine.ts` returns static workflow-platform schemas/code/checklist for all 3 project blueprints.
- **`config.ts`**: unconditionally sets `dns.setServers(["8.8.8.8", "1.1.1.1"])` on startup.
