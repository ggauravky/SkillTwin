# SkillTwin

SkillTwin is an evidence-based AI Developer Career Twin. It connects resume claims, target job descriptions, GitHub repository signals, interview readiness, and ATS-ready LaTeX resume generation inside a unified workspace—grounded in verifiable evidence rather than opaque AI estimates.

---

## Key Capabilities

- **Developer Twin & Readiness Dashboard**: Overview of career readiness, matched vs. missing competencies, activity ledger, and prioritized next actions.
- **Resume & Job Description Intelligence**: PDF resume ingestion (`pdf-parse`) and structured job description extraction supporting deterministic local parsing as well as Gemini (`GEMINI_API_KEY`).
- **Skill Matrix & Gap Analysis**: Evidence-weighted matching across target roles with drill-down evidence inspection.
- **Resume Optimizer & Role Tailoring**: Side-by-side bullet rewrite diffs (accept/reject workflow) and job-specific resume tailoring.
- **LaTeX Resume Studio**: Built-in editor and ATS-oriented template generator (`jakes-resume`, `minimal-ats`, `executive-standard`) with LaTeX pre-sanitization and PDF compilation via local `tectonic` / `pdflatex` or the open-source `latexonline.cc` fallback.
- **GitHub Evidence Corroboration**: Verifies resume skill claims against repository metadata through the GitHub REST API.
- **Project Recommendations & Interview Simulator**: Gap-closing project blueprints and role-specific technical interview practice with structured evaluation.
- **Public Verified Twin & Recruiter Matcher**: Shareable public developer profile (`/api/public` / `/api/v1/public`) allowing recruiters to inspect corroborated skills and evaluate job description fit.
- **Authentication & Multi-Provider OAuth**: Email/password accounts with OTP email verification and password reset (`nodemailer`), HTTP-only JWT cookie sessions, and Google, GitHub, and LinkedIn OAuth 2.0 account linking (see [docs/OAUTH_SETUP.md](docs/OAUTH_SETUP.md)).

---

## Monorepo Architecture

```text
SkillTwin/
├── apps/
│   ├── api/                 # Express + TypeScript backend API (port 4000 in dev)
│   └── web/                 # React 18 + Vite + Tailwind CSS frontend (port 5173 in dev)
├── packages/
│   └── contracts/           # Shared Zod schemas and TypeScript domain contracts (@skilltwin/contracts)
├── docs/
│   └── OAUTH_SETUP.md       # Step-by-step OAuth 2.0 configuration guide
├── .github/workflows/ci.yml # CI validation workflow (typecheck, lint, test, build)
├── render.yaml              # Render deployment blueprint for @skilltwin/api
└── vercel.json              # Vercel build and SPA rewrite configuration for @skilltwin/web
```

### Tech Stack

- **Frontend (`@skilltwin/web`)**: React 18, TypeScript, Vite 6, Tailwind CSS, Lucide Icons, Vitest + Testing Library
- **Backend (`@skilltwin/api`)**: Node.js 22+, Express 4, TypeScript (`tsx` in dev), Zod, MongoDB (`mongodb`), Pino, Helmet, CORS, Express Rate Limit, Multer, `pdf-parse`, Nodemailer, Vitest + Supertest
- **Contracts (`@skilltwin/contracts`)**: Shared Zod schemas and compiled TypeScript types

---

## Run Locally

### Prerequisites

- **Node.js** `>= 22`
- **pnpm** `9.15.4` (or use `npx --yes pnpm@9.15.4`)
- Optional external services depending on which features you enable:
  - **MongoDB** (`MONGODB_URI`) for persistent multi-user storage
  - **Google Gemini API key** (`GEMINI_API_KEY`) for LLM-backed extraction/interpretation (deterministic local fallbacks work without a key)
  - **SMTP credentials** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) for OTP verification and password reset emails
  - **OAuth credentials** for Google, GitHub, or LinkedIn sign-in

### 1. Install Dependencies

From the repository root:

```powershell
npx --yes pnpm@9.15.4 install
```

### 2. Configure Environment

Copy `.env.example` to `.env` in the repository root and update the values you need:

```powershell
Copy-Item .env.example .env
```

Key environment variables (loaded from root `.env` by `apps/api/src/config.ts`):

| Variable | Purpose | Default / Notes |
| --- | --- | --- |
| `API_PORT` / `PORT` | Backend server port | `4000` locally (`10000` in `render.yaml`) |
| `API_BASE_URL` | Public URL of the API server | `http://localhost:4000` |
| `WEB_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection string | Optional in local mode |
| `GEMINI_API_KEY` | Gemini API key for AI modules | Optional (falls back to deterministic provider) |
| `JWT_SECRET` / `COOKIE_SECRET` | Session signing secrets (min 16 chars) | Development defaults provided in `config.ts` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Outbound email for OTP & password reset | Optional for local UI exploration |
| `GOOGLE_*`, `GITHUB_*`, `LINKEDIN_*` | Social OAuth client ID, secret, callback URL | See [docs/OAUTH_SETUP.md](docs/OAUTH_SETUP.md) |
| `VITE_API_URL` | Frontend API base URL for Vite builds | Set in Vercel / frontend env |

### 3. Start Development Servers

```powershell
npm run dev
```

Or run both workspace filters explicitly with pnpm:

```powershell
npx --yes pnpm@9.15.4 --parallel --filter @skilltwin/api --filter @skilltwin/web dev
```

- Web app: `http://localhost:5173`
- API server: `http://localhost:4000` (health check at `GET /health`)

---

## Validate & Build

Run from the repository root (matches `.github/workflows/ci.yml`):

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

Package-scoped commands (for example `npm --prefix apps/web test` or `npm --prefix apps/api test`) can also be run individually inside `apps/web`, `apps/api`, or `packages/contracts`.

---

## Deployment

### Backend on Render

`render.yaml` defines the `skilltwin-api` Node web service:

- **Build command**: installs dependencies with `pnpm@9.15.4`, builds `@skilltwin/contracts`, and compiles `@skilltwin/api`
- **Start command**: `node apps/api/dist/server.js`
- **Health check**: `/health`
- Configure secret environment variables (`MONGODB_URI`, `GEMINI_API_KEY`, `SMTP_PASS`, and OAuth secrets) in the Render dashboard.

### Frontend on Vercel

`vercel.json` configures the Vite SPA deployment:

- **Build command**: `pnpm --filter @skilltwin/contracts build && pnpm --filter @skilltwin/web build`
- **Output directory**: `apps/web/dist`
- **Environment variable**: Set `VITE_API_URL` to your deployed backend URL (for example, the Render service URL).
