# Frontend Web Reference (`@skilltwin/web`)

Path: `apps/web/` · Stack: React 18, TypeScript, Vite 6, Tailwind CSS 3.4.17, `@clerk/react`, `lucide-react`.

---

## 1. Entry, Vite Env & Bootstrap

- **`index.html`**: inline anti-FOUC script reads `localStorage.getItem("skilltwin_theme")` (fallback: `prefers-color-scheme: dark`) and sets `data-theme`, `style.colorScheme`, `.dark` on `<html>`, and `<meta name="theme-color">` (`#141415` dark / `#2563EB` light).
- **`vite.config.ts`**: outside `mode === "test"`, loads `VITE_*` and `CLERK_PUBLISHABLE_KEY` from both `<repo-root>` and `apps/web`. Injects `VITE_CLERK_PUBLISHABLE_KEY` (fallback order: `web VITE_` → `root VITE_` → `web CLERK_` → `root CLERK_`) and `VITE_API_URL` via `define`. Vitest uses `jsdom`, `globals: true`.
- **`src/main.tsx`**: `<StrictMode> → <ThemeProvider> → <ClerkRuntimeProvider> → <RootWithClerk> → <ClerkProvider> → <App />`. Configures Clerk theme variables dynamically from `isDark`, `signInUrl="/login"`, `signUpUrl="/signup"`, fallback redirect `/dashboard`, `afterSignOutUrl="/"`, and History API `routerPush`/`routerReplace` dispatching `"skilltwin:navigate"`.

---

## 2. Routing & Navigation (`src/App.tsx`, `src/types/navigation.ts`)

Clean History API routing (no hash `#/` needed, though legacy hash URLs are normalized via `replaceState`). Listens to `hashchange`, `popstate`, and custom `skilltwin:navigate`.

| `ActiveScreen` | Canonical Path | Recognized Aliases | Auth |
| --- | --- | --- | --- |
| `landing` | `/` | `home`, `""` | Public (redirects auth'd → `/dashboard`) |
| `login` | `/login` | `/login/*`, Clerk callbacks | Public (redirects auth'd → `/dashboard`) |
| `signup` | `/signup` | `/signup/*`, `/register` | Public (redirects auth'd → `/dashboard`) |
| `public_twin` | `/@<handle>` | `/p/<handle>`, `/twin/<handle>`, `#/@...` | Public |
| `privacy` / `terms` / `cookies` / `ai_policy` | `/privacy`, `/terms`, `/cookies`, `/ai-policy` | `privacy-policy`, `terms-of-service`, `cookie-policy`, `transparency` | Public |
| `dashboard` | `/dashboard` | — | Protected |
| `resume_upload` (alias `resume`) | `/resume` | `resume-upload` | Protected |
| `resume_view` | `/resume-view` | — | Protected |
| `skill_matrix` (alias `skills`) | `/skills` | `skill-matrix` | Protected |
| `jd_upload` | `/job-upload` | `job-upload` | Protected |
| `jd_analysis` (alias `job_analysis`) | `/job-analysis` | `job`, `jd-analysis` | Protected |
| `gap_analysis` | `/gap-analysis` | `gaps` | Protected (auto-runs if `matrix && job && !gapReport`) |
| `resume_improvement` (alias `recommendations`) | `/recommendations` | `resume-improvement` | Protected (auto-runs if prereqs exist) |
| `tailored_resume` | `/tailored-resume` | `tailored`, `tailoring` | Protected (auto-runs if prereqs exist) |
| `interview_simulator` | `/interview-simulator` | `interview`, `simulator` | Protected |
| `project_recommendations` | `/projects` | `project-recommendations`, `recommended-projects` | Protected |
| `evidence` | `/evidence` | `evidence-page`, `github-evidence`, `github` | Protected |
| `latex_studio` | `/latex-studio` | `latex`, `latex_studio` | Protected |
| `profile` / `settings` | `/profile`, `/settings` | — | Protected |

> **Routing quirks:** `/sign-in` and `/sign-up` are **not** recognized (fall back to `landing`). `handleStartNewInterview` in `App.tsx` still writes `window.location.hash = "#/interview-simulator"`. Several upload/run handlers call `setCurrentScreen()` without `syncBrowserUrlForScreen()`.

---

## 3. State, Contexts & `localStorage`

No external store (Redux/Zustand) is used; all workspace state lives in `useState` hooks inside `App.tsx`.

- **Exact `localStorage` keys** (zero `sessionStorage` usage):
  1. **`skilltwin_theme`** (`ThemeContext.tsx`) — `"light" | "dark"`, no TTL. Supports View Transitions radial clip-path animation with `.theme-transitioning` fallback and `prefers-reduced-motion` guard.
  2. **`skilltwin_workspace_cache_v1`** (`lib/workspaceCache.ts`) — version `1`, TTL `7 * 24 * 60 * 60 * 1000` (7 days). Stores `clerkId`, `currentUser`, `resume`, `matrix`, `job`, `jobAnalysis`, `gapReport`, `optimization`, `tailoredResume`, `editedResumeDraft`, `savedLatexState`, `readinessReport`, `interviewSession`, `interviewHistory`, `projectRecommendations`, `activeBlueprint`, `githubReport`, `analyzedRepositories`, `githubUsername`, `updatedAt`. `githubToken` is **never** persisted (memory only).
- **`ClerkRuntimeContext.tsx`**: exports `decodeClerkFapiHost`, `getClerkKeyMode`, and provides `{ publishableKey, isResolvingKey, diagnostics, retryConfigFetch }`. Falls back to `GET /api/v1/auth/config` (6s timeout) if build-time key is missing.
- **`lib/resumeDraft.ts`**: pure merge utility `buildEditedResumeDraft(masterResume, tailoredResume, decisions)` returning a standalone `ResumeExtraction` clone (accept/reject/custom edits for summary, skills, experience bullets by `(company, role)` with `experience[0]` fallback, and projects by name).

---

## 4. API Client (`src/api/client.ts`)

- **Base URL**: `VITE_API_URL` → else if hostname is not `localhost`/`127.0.0.1`, `https://skilltwin-api-hafc.onrender.com`, else `http://localhost:4000`.
- **Auth attachment**: `setAuthTokenGetter(() => getToken())`. **Important inconsistency:** only auth/profile/resume/job/gap calls attach Bearer headers + `credentials: "include"`. All optimizer (except `rewriteResumeDraft` which sends Bearer without `credentials`), readiness, simulator, projects, github, and latex calls **omit** Bearer tokens and `credentials`.
- **No timeouts/retries** and **no Content-Type check** before `response.json()`.

| Category | Exported Functions → Endpoint | Auth Header / `credentials` |
| --- | --- | --- |
| Auth / Profile | `getCurrentUser` (`/api/v1/auth/me`), `getUserProfile`* (`GET /api/v1/profile`), `updateUserProfile` (`PATCH /api/v1/profile`), `checkUsernameAvailability` (`/api/v1/profile/check-username/:u`) | Yes / `include` |
| Public Twin | `getPublicTwinProfile` (`GET /api/v1/public/twin/:u`), `matchRecruiterJobDescription` (`POST /api/v1/public/twin/:u/match`) | Public / No |
| Resume | `uploadResumeFile`, `uploadResumeText`, `getResume`, `getLatestResume`, `getResumeMatrix` (`/api/v1/resumes/...`) | Yes / `include` |
| Jobs | `uploadJobFile`, `uploadJobText`, `getJob`, `getLatestJob`, `getJobAnalysis` (`/api/v1/jobs/...`) | Yes / `include` |
| Gap | `compareGap`, `getGapReport`, `getLatestGapReport` (`/api/v1/gap/...`) | Yes / `include` |
| Optimizer | `rewriteResumeDraft` (`/api/v1/optimizer/rewrite-resume`) | Bearer only (no `credentials`) |
| Optimizer | `optimizeResume`, `getOptimizationReport`, `getLatestOptimizationReport`*, `tailorResume`, `getLatestTailoredResume`* | **No / No** |
| Readiness | `evaluateReadiness`, `getLatestReadiness`* | **No / No** |
| Simulator | `startInterviewSession`, `submitInterviewAnswer`, `completeInterviewSession`*, `getInterviewSession`, `getInterviewHistory`, `getLatestInterviewSession`* | **No / No** |
| Projects | `getProjectRecommendations`, `getLatestProjectRecommendations`*, `generateProjectBlueprint`, `getProjectBlueprint`* | **No / No** |
| GitHub | `connectGithub`, `compareGithubEvidence`*, `getGithubStatus`*, `getLatestGithubReport`*, `getGithubRepositories`*, `syncGithub`* | **No / No** |
| LaTeX | `compileLatex`, `generateLatex`*, `getLatexStatus`* | **No / No** |

*(\* = currently unused in `App.tsx` / UI views.)*

---

## 5. Complete Component Inventory (34 Components / 18 Folders)

| Folder | Component | Role & Key Details |
| --- | --- | --- |
| `auth/` | `ClerkAuthPanel` | Wraps Clerk `<SignIn>` / `<SignUp>` in error boundary + `<ClerkLoading>` (8s slow warning) + `<ClerkFailed>` + diagnostics |
| `auth/` | `LoginView`, `SignupView` | Standalone auth shells with logo, Back to Home, `ThemeToggle`, cross-link, `<ClerkAuthPanel>` |
| `common/` | `Badge` | `.badge badge-${variant}` (**bug:** `primary`/`warning`/`info` lack CSS rules) |
| `common/` | `Button` | `.btn` wrapper with `loading` spinner (`Loader2`) |
| `common/` | `Card` | `.twin-panel` wrapper with optional `.panel-header` |
| `common/` | `EmptyState` | Dashed empty state panel |
| `common/` | `LoadingState` | Centered spinner (**unused**) |
| `common/` | `PipelineProgressBanner` | Asymptotic fake progress bar (6% → 94%) with stage captions |
| `common/` | `ProgressBar` | Horizontal bar with hardcoded hex thresholds |
| `common/` | `ThemeToggle` | 32×32 Sun/Moon button calling `toggleTheme(e)` |
| `layout/` | `Shell` | Combines `Sidebar`, mobile backdrop (Escape + body lock), `Header`, `<main class="content-container">`, and 5-tab mobile bottom nav |
| `layout/` | `Header` | 56px sticky bar: mobile menu, status dot, role (mono), `ThemeToggle`, Reset, Clerk `<UserButton>` or fallback dropdown |
| `layout/` | `Sidebar` | 256px desktop / 272px mobile slide-over, 12 nav routes + hidden `nav-jd-upload` button; hardcoded `v0.2` & `"Evidence Verified"` |
| `landing/` | `LandingPage` | Marketing page with hero dossier preview (`SAMPLE_VERIFICATION_ROWS`), 5-step pipeline, 4 capabilities, verification section, footer legal links |
| `legal/` | `PolicyPageView` | Privacy, Terms, Cookies, AI Transparency articles (dated Dec 2026) |
| `dashboard/` | `DashboardView` | Cleanest token-styled view: readiness score breakdown, coverage, evidence tiers, top gaps, strengths/deficits, right-rail next actions (**critical Hooks bug** — see known issues) |
| `resume/` | `ResumeUploadView` | 4-step stepper (step 4 unreachable), upload/paste tabs, live PDF iframe or raw text preview |
| `resume/` | `ResumeStructuredView` | Structured entities vs raw text toggle |
| `matrix/` | `SkillMatrixView` | KPI strip, 18 category tabs (with alias duplicates), search + 4 selects, 8-column table |
| `matrix/` | `EvidenceDrawer` | Right slide-over (max 520px) showing citations, missing evidence, related skills |
| `job/` | `JobUploadView` | Paste/upload JD form (`paste` default) + active benchmark card |
| `job/` | `JobAnalysisView` | KPI strip, req/pref filters, competency cards, 8 keyword cards (**omits `cybersecurity`**), raw text drawer |
| `gap/` | `GapAnalysisView`, `GapItemCard` | Alignment scorecard + expandable scoring model, 5 clickable metric buckets, 6 filter tabs, priority cards |
| `optimizer/` | `ResumeOptimizerView`, `BulletDiffCard` | Two modes (`workspace` / `optimized_resume`), locked original vs 8 tabs, accept/reject diffs, truth constraints |
| `tailoring/` | `JobSpecificResumeView` | Two modes (`comparison` / `document`), inline summary/bullet/project/skill edits, direct `compileLatex` PDF download |
| `simulator/` | `InterviewSimulatorView` | Session progress, Q&A flow, 4-dimension evaluation, history modal, final report transcript |
| `projects/` | `ProjectRecommendationsView` | 3 expandable project cards + Blueprint modal (topology, API table, DB schema, copyable templates, checklist) |
| `evidence/` | `EvidencePageView` | GitHub username + optional PAT form, discrepancy callouts, KPI cards, repo grid + drawer, cross-verification matrix |
| `latex/` | `LatexStudioView` | Visual Editor + mounted Raw LaTeX `<textarea>` + AI Rewrite bar + live debounced PDF iframe + template/font/margin selectors + 1-page budget bar + Auto-Fit |
| `profile/` | `ProfileView` | Profile edit, Public Twin settings (debounced handle check, 6 `role="switch"` toggles, 500-char pitch, share/preview), Clerk Account card |
| `public/` | `PublicTwinView` | Unauthenticated `/@username` dossier + interactive Recruiter JD Matcher (3 `SAMPLE_JD_PRESETS`), category skill filter, projects |

---

## 6. Test Suite Summary (`apps/web/src/__tests__/`)

7 files, **35 tests** (mocks `@clerk/react`):
- `App.test.tsx` (14): landing/policy clean routing, login/signup flows, standalone views, empty states across 8 views, `PipelineProgressBanner`, `LatexStudioView` smoke test, cached auth redirect, mocked PDF Blob preview.
- `ClerkAuth.test.tsx` (4): Header dropdown/logout, `ProfileView` Clerk card, missing-key diagnostics, `decodeClerkFapiHost`/`getClerkKeyMode`.
- `LatexStudio.test.tsx` (6): fields render, auto-compile & download, error log UI, template/font/margin switching, visual edit + `rewriteResumeDraft`, `buildEditedResumeDraft` unit test.
- `PublicTwin.test.tsx` (3): dossier render, JD matcher flow, 404/private state.
- `PublicTwinProfileSettings.test.tsx` (4): initial state, toggles/pitch, debounced availability check + save, `/@handle` copy link & preview.
- `ThemeToggle.test.tsx` (2): light↔dark toggle & persistence, saved dark restore.
- `WorkspaceCache.test.tsx` (2): save/restore/clear roundtrip, corrupt JSON recovery.

*(Notable test gaps: no tests for `DashboardView` with data, `SkillMatrixView`/`EvidenceDrawer`, `GapAnalysisView`, `JobAnalysisView`, `ResumeOptimizerView`, `JobSpecificResumeView`, `InterviewSimulatorView`, or `api/client.ts`.)*
