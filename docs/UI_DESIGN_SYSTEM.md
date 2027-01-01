# UI Design System, Theming & Polish Guide

Essential context for UI updates on `main` (commit `07ab957`). Source files: `apps/web/src/styles/globals.css`, `apps/web/tailwind.config.js`, and `apps/web/index.html`.

---

## 1. Visual Theme Architecture ("Graphite Ramp — Paper & Ink")

- **Tailwind dark mode config**: `darkMode: ["class", '[data-theme="dark"]']`.
- **Single brand accent**: Cobalt (`#2563eb` light / `#3b82f6` dark).
- **Fonts**: `Inter` (`400–800`) and `JetBrains Mono` (`400–600`), loaded from Google Fonts in `globals.css`.
- **Theme switch transition**: Uses the View Transitions API radial clip-path (`theme-circle-reveal`, `700ms cubic-bezier(0.4, 0, 0.2, 1)`, `--theme-transition-x/y/r`), with `html.theme-transitioning` `520ms` CSS color transition fallback (`580ms` cleanup timeout) and `prefers-reduced-motion` guard.
- **Theme toggle control (`ThemeToggle.tsx`)**: Tactile Eclipse pill switch (`58×32px`) with a spring-animated puck and morphing eclipse mask. No `title` tooltip is rendered on hover (uses `aria-label`, `aria-pressed`, and `sr-only` text for accessibility).
- **Brand mark (`SkillTwinLogo.tsx` & `public/favicon.svg`)**: Geometric overlapping-square SVG mark using a mask cutout and `SkillTwin` wordmark (`sm` / `md` / `lg`).
- **Shared public navbar (`SiteNavbar.tsx`)**: Floating frosted-glass header (`bg-surface-canvas/80 backdrop-blur-xl` on scroll) with a fixed viewport-top `1.5px` scroll progress hairline (`useScroll` + `useSpring`). Reused across `LandingNavbar`, `LoginView`, `SignupView`, `PolicyPageView`, and `PublicTwinView`. `LandingNavbar` adds a pure-CSS sliding active pill (`300ms cubic-bezier(0.25, 1, 0.5, 1)`) and an `800ms` scroll-spy lock.

### Color Tokens (`:root` vs `[data-theme="dark"]`)

| Token | Light (`:root`) | Dark (`[data-theme="dark"]`) |
| --- | --- | --- |
| `--bg-canvas` / `--bg-surface` | `#ffffff` | `#19191b` |
| `--bg-sidebar` | `#ffffff` | `#0f0f10` |
| `--bg-subtle` | `#fafafa` | `#141415` |
| `--bg-elevated` / `--bg-hover` | `#f4f4f5` | `#232325` |
| `--bg-active` | `#eff6ff` | `rgba(59, 130, 246, 0.14)` |
| `--border-hairline` | `rgba(23, 23, 23, 0.08)` | `rgba(237, 237, 237, 0.08)` |
| `--border-subtle` | `#e5e5e5` | `rgba(237, 237, 237, 0.10)` |
| `--border-strong` | `#d4d4d4` | `rgba(237, 237, 237, 0.18)` |
| `--border-accent` / `--border-focus` | `#2563eb` | `#3b82f6` |
| `--border-active-soft` | `#bfdbfe` | `rgba(59, 130, 246, 0.35)` |
| `--text-primary` | `#171717` | `#ededed` |
| `--text-secondary` | `#525252` | `#a1a1a6` |
| `--text-muted` | `#737373` | `#85858b` |
| `--text-accent` | `#1d4ed8` | `#60a5fa` |
| `--color-primary-blue` | `#2563eb` | `#3b82f6` |
| `--color-dark-blue` | `#1d4ed8` | `#2563eb` |
| `--color-match` / text / bg / border | `#16a34a` / `#166534` / `#f0fdf4` / `#bbf7d0` | `#4cc38a` / `#86efac` / `rgba(76,195,138,0.12)` / `0.28` |
| `--color-partial` / `--color-weak` | `#b45309` / `#92400e` / `#fffbeb` / `#fde68a` | `#f59e0b` / `#fcd34d` / `rgba(245,158,11,0.12)` / `0.28` |
| `--color-gap` | `#dc2626` / `#991b1b` / `#fef2f2` / `#fecaca` | `#e5484d` / `#fca5a5` / `rgba(229,72,77,0.12)` / `0.28` |
| `--color-optional` | `#525252` / `#fafafa` / `#e5e5e5` | `#a1a1a6` / `#232325` / `rgba(237,237,237,0.10)` |

### Radii, Shadows & Motion
- Radii: `--radius-sm: 6px`, `--radius-md: 8px`, `--radius-lg: 12px`, `--radius-xl: 16px` (nested: inner = outer − padding).
- Shadows: `--shadow-sm`, `--shadow-md`, `--shadow-lg` plus neutral Graphite button hover shadows (`--shadow-btn-hover`, `--shadow-btn-primary-hover`, `--shadow-btn-danger-hover`; black alphas in both light and dark modes).
- Standard easing & transitions: `--ease-standard: cubic-bezier(0.22, 1, 0.36, 1)`. `.btn` hover transitions use `360ms cubic-bezier(0.25, 1, 0.5, 1)` for color/border/background, `380ms` for `box-shadow`, and `320ms` for `transform`.
- Stage entrance & loading utilities: `.animate-stage-enter` (`550ms`), `.animate-stage-enter-delay-1` (`600ms`, `70ms` delay), `.animate-stage-enter-delay-2` (`650ms`, `140ms` delay), and `.skilltwin-loading-bar` (all guarded by `prefers-reduced-motion`).

### Tailwind Extensions (`tailwind.config.js`)
- `brand.{blue, blue-hover, dark, navy, light}`
- `surface.{canvas, subtle, muted}`
- `border.{subtle, strong, active}`
- `content.{primary, secondary, muted}` *(note: NO `content.tertiary`!)*
- `status.{success, warning, error}`
- `fontFamily.{sans, mono}`, `boxShadow.{subtle, card, popover}`, `borderRadius.{sm, DEFAULT, md, lg, xl}`.

---

## 2. Global CSS Classes (`globals.css`)

- **Shell**: `.app-shell`, `.sidebar` (fixed `256px` desktop `>=768px`, `272px/85vw` slide-over `<768px` via `.sidebar-open`), `.main-wrapper`, `.top-bar` (`56px` sticky), `.content-container` (max `1280px`, `pb-80px`).
- **Panels & Stats**: `.twin-panel`, `.panel-header`, `.panel-title`, `.panel-desc`, `.stat-card`, `.stat-label`, `.stat-value` (`tabular-nums`), `.stat-subtext`.
- **Buttons**: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-danger`, `.btn-sm`, `.btn-lg`.
- **Badges**: `.badge`, `.badge-match`, `.badge-gap`, `.badge-partial`, `.badge-weak`, `.badge-optional`, `.badge-neutral`. *(Missing: `.badge-primary`, `.badge-warning`, `.badge-info`.)*
- **Data / Workflows**: `.progress-track`/`.progress-fill`, `.tabs-header`/`.tab-btn`, `.data-table`, `.diff-container`/`.diff-original`/`.diff-improved`/`.diff-warning`, `.dropzone`.
- **Base inputs**: wrapped in `:where(...)` (zero specificity) so Tailwind padding/sizing utilities always win.
- **Primary breakpoint**: `768px` (`md:`). Note: no `xs:` breakpoint is configured.

---

## 3. Three Styling Styles Currently Mixed Across Views

When refactoring or polishing UI, expect three different patterns:

1. **Modern token-based Tailwind** *(cleanest — follow this pattern for new UI work)*:
   `DashboardView`, `GitHubContributionsCard`, `EvidencePageView` *(refactored to semantic tokens in `07ab957`)*, `LandingPage`, `LandingNavbar`, `SiteNavbar`, `PublicTwinView`, `PolicyPageView`, `LoginView`, `SignupView`, `LatexStudioView`, `Header`, `Shell`, `Sidebar`, `ThemeToggle`, `SkillTwinLogo`.
2. **Inline `style={{ ... }}` using CSS variables**:
   `GapAnalysisView`, `GapItemCard`, `SkillMatrixView`, `EvidenceDrawer`, `JobAnalysisView`, `JobUploadView`, `ResumeUploadView`, `ResumeStructuredView`, `ResumeOptimizerView`, `BulletDiffCard`, `JobSpecificResumeView`, `EmptyState`, `LoadingState`.
3. **Legacy Tailwind palette classes (`slate-*`, `blue-*`, `emerald-*`, `amber-*`, `purple-*`) relying on `!important` dark-mode shims in `globals.css`**:
   `InterviewSimulatorView`, `ProjectRecommendationsView`, `ProfileView`.

---

## 4. High-Impact UI / Dark Mode / Accessibility Polish Targets

### Broken or Undefined Utility Classes (Tailwind 3.4.17)
- `text-content-tertiary`: **resolved** in `EvidencePageView.tsx` (now `0` occurrences after commit `07ab957`).
- Tailwind v4 classes used on v3: `shadow-2xs` (`ProfileView`, `ProjectRecommendationsView`), `backdrop-blur-xs` (`ProjectRecommendationsView`).
- Invalid sizing/spacing/breakpoints: `w-18 h-18` (`ProfileView`), `xs:inline` (`Header`).
- Undefined `Badge` variants: `primary` (`BulletDiffCard`, `ResumeOptimizerView`, `JobSpecificResumeView`), `info` & `warning` (`ProjectRecommendationsView`).

### Dark-Mode & Light-Mode Contrast Gaps
- Unmapped Tailwind colors in dark mode: `bg-purple-*`, `bg-sky-*`, `bg-indigo-*`, `bg-blue-100`, `bg-emerald-100`, `bg-amber-100`, `bg-amber-50/90`, `bg-white/80`, `bg-blue-50/30|60|70`, `bg-amber-50/30`, `bg-gray-100`, `text-amber-950`, `text-rose-600` (affecting `InterviewSimulatorView`, `ProjectRecommendationsView`, `ProfileView`; `EvidencePageView` retains minor `bg-sky-400`/`bg-slate-400` dots at lines 373–374).
- Hardcoded inline `color: "#92400e"` on amber/weak backgrounds (`EvidenceDrawer`, `BulletDiffCard`, `ResumeOptimizerView`, `JobSpecificResumeView`) — should be `var(--color-partial-text)`.
- Hardcoded `#f87171` error text in `ResumeUploadView` and `JobUploadView` (low contrast in light mode) — should use `var(--color-gap-text)`.

### Accessibility & UX Gaps
- Clickable non-button elements: `SkillMatrixView` `<tr>`, `GapAnalysisView` metric cards, `JobAnalysisView` raw-text drawer toggle, `ResumeUploadView`/`JobUploadView` dropzones.
- Modals/drawers missing `role="dialog"`, `aria-modal`, Escape handling, or backdrop click-to-close: `EvidenceDrawer`, `ProjectRecommendationsView` Blueprint modal, `InterviewSimulatorView` History modal.
- `Header` fallback dropdown lacks click-outside/Escape dismissal; closed mobile `Sidebar` lacks `aria-hidden` / `inert`.
- Concatenated `aria-label` strings in `JobAnalysisView` (`"Compare With My Skills • Compare Against My Skills"`).
- `ResumeUploadView` stepper step 4 is unreachable (max computed step is `3`).
- `Sidebar` displays hardcoded `v0.2` and unconditional `"Evidence Verified"`.
- `LandingPage` `"Get Started"` routes signed-out users to `/login` instead of `/signup`.
- `ProfileView` prefixes input with hardcoded `skilltwin.dev/@` while copying `window.location.origin/@handle`.
