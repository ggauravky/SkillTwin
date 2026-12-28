import React, { useState } from "react";
import {
  Terminal,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  GitCompare,
  Code2,
  FileSearch,
  GitBranch,
  FileCode2,
  MessageSquare,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { Button } from "../common/Button.js";
import { Badge } from "../common/Badge.js";
import { ThemeToggle } from "../common/ThemeToggle.js";

interface LandingPageProps {
  onEnterApp: () => void;
  onNavigate?: (screen: string) => void;
}

const SAMPLE_VERIFICATION_ROWS = [
  {
    skill: "React & TypeScript",
    status: "Verified",
    variant: "match" as const,
    confidence: "92%",
    evidence: "2 production repos · component & hook architecture",
    barWidth: "92%",
    barColor: "bg-status-success",
  },
  {
    skill: "PostgreSQL",
    status: "Verified",
    variant: "match" as const,
    confidence: "86%",
    evidence: "Indexed schemas & query optimization in API repo",
    barWidth: "86%",
    barColor: "bg-status-success",
  },
  {
    skill: "Docker",
    status: "Partial",
    variant: "partial" as const,
    confidence: "48%",
    evidence: "Listed in skills; no Dockerfile or compose manifest",
    barWidth: "48%",
    barColor: "bg-status-warning",
  },
  {
    skill: "Automated Testing",
    status: "Critical Gap",
    variant: "gap" as const,
    confidence: "0%",
    evidence: "Required by JD; no unit or integration suites found",
    barWidth: "0%",
    barColor: "bg-status-error",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Resume Ingestion",
    detail: "Parse experience bullets, projects, and claimed stack cleanly from PDF or text.",
  },
  {
    step: "02",
    title: "Skill Matrix",
    detail: "Normalize skill aliases and weigh evidence across work, projects, and code.",
  },
  {
    step: "03",
    title: "Job Benchmarking",
    detail: "Separate mandatory qualifications from preferred engineering criteria.",
  },
  {
    step: "04",
    title: "Gap Classification",
    detail: "Score five deterministic readiness tiers so missing proof stands out clearly.",
  },
  {
    step: "05",
    title: "Grounded Export",
    detail: "Revise bullets from verified facts and compile single-column ATS LaTeX PDFs.",
  },
];

const WORKSPACE_CAPABILITIES = [
  {
    id: "latex",
    tag: "ATS Studio",
    title: "LaTeX Resume Studio",
    description:
      "Generate and edit single-column ATS resumes (Jake's Resume, Minimal ATS, Executive Standard) with automatic TeX pre-sanitization and direct PDF compilation.",
    icon: FileCode2,
    highlights: ["Pre-sanitized TeX output", "Page budget meter", "One-click PDF export"],
  },
  {
    id: "github",
    tag: "Evidence API",
    title: "GitHub Code Corroboration",
    description:
      "Verify claimed resume technologies against real repository languages, commit signals, and project manifests via the GitHub REST API without scraping.",
    icon: GitBranch,
    highlights: ["Language signal extraction", "Claimed vs. code audit", "Auth kept separate"],
  },
  {
    id: "simulator",
    tag: "Interview Prep",
    title: "Profile-Aware Interview Simulator",
    description:
      "Practice technical questions generated specifically around your project architecture and weak competencies, with structured feedback notes.",
    icon: MessageSquare,
    highlights: ["Role-targeted prompts", "Weak-gap focus", "Session history"],
  },
  {
    id: "public-twin",
    tag: "Shareable Link",
    title: "Public Verified Twin Dossier",
    description:
      "Publish a clean @username dossier where hiring managers inspect corroborated skills and test job description fit against your evidence in real time.",
    icon: ShieldCheck,
    highlights: ["Granular privacy toggles", "Live recruiter JD matcher", "Shareable @handle"],
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp, onNavigate }) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const openPolicy = (screen: "privacy" | "terms" | "cookies" | "ai_policy") => {
    setMobileNavOpen(false);
    if (onNavigate) {
      onNavigate(screen);
    }
  };

  return (
    <div className="min-h-screen bg-surface-subtle text-content-primary w-full max-w-full overflow-x-hidden flex flex-col">
      {/* Quiet Top Navigation */}
      <header className="border-b border-border-subtle bg-surface-canvas sticky top-0 z-30">
        <nav className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-7 h-7 rounded-sm bg-brand-blue flex items-center justify-center text-white shrink-0">
                <Terminal size={15} strokeWidth={1.5} />
              </div>
              <span className="text-lg font-semibold tracking-tight text-content-primary">
                Skill<span className="text-brand-blue">Twin</span>
              </span>
              <span className="hidden lg:inline-block h-4 w-px bg-border-subtle ml-1" aria-hidden="true" />
              <span className="hidden lg:inline text-xs text-content-muted">
                Developer Career Intelligence
              </span>
            </div>

            <div className="hidden md:flex items-center gap-5 text-sm font-medium text-content-secondary">
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="hover:text-content-primary transition-colors"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("capabilities")}
                className="hover:text-content-primary transition-colors"
              >
                Capabilities
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("verification-model")}
                className="hover:text-content-primary transition-colors"
              >
                Verification
              </button>
              <button
                type="button"
                onClick={() => openPolicy("ai_policy")}
                className="hover:text-content-primary transition-colors"
              >
                AI Policy
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={onEnterApp}
              className="hidden sm:inline-flex border-transparent bg-transparent shadow-none hover:bg-surface-muted text-content-secondary hover:text-content-primary"
            >
              Sign In
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={onEnterApp}
            >
              Get Started
            </Button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-surface-canvas text-content-secondary hover:text-content-primary transition-colors"
            >
              {mobileNavOpen ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
            </button>
          </div>
        </nav>

        <div
          className={`md:hidden grid transition-[grid-template-rows,opacity] duration-200 ease-out border-t border-border-subtle bg-surface-canvas ${
            mobileNavOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none border-t-transparent"
          }`}
          aria-hidden={!mobileNavOpen}
        >
          <div className="overflow-hidden">
            <div className="px-4 py-3 space-y-1.5">
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="block w-full text-left px-2 py-2 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("capabilities")}
                className="block w-full text-left px-2 py-2 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                Capabilities
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("verification-model")}
                className="block w-full text-left px-2 py-2 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                Verification
              </button>
              <button
                type="button"
                onClick={() => openPolicy("privacy")}
                className="block w-full text-left px-2 py-2 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                Privacy &amp; Policies
              </button>
              <div className="pt-2 mt-1 border-t border-border-subtle flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onEnterApp} className="w-full justify-center">
                  Sign In
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-12 md:pt-20 pb-20">
        {/* Asymmetric Split Hero (Enlarged Display Scale) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pb-20 border-b border-border-subtle">
          {/* Left: Editorial Copy & Primary Action */}
          <div className="lg:col-span-6 text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-medium tracking-[-0.03em] leading-[1.06] text-content-primary mb-6">
              Understand your skills.{" "}
              <span className="text-brand-blue">Match them to the right opportunities.</span>
            </h1>

            <p className="text-lg sm:text-xl text-content-secondary max-w-xl mb-8 leading-relaxed">
              Quantify your actual skills with evidence. SkillTwin evaluates claimed versus demonstrated
              technical abilities, benchmarks them against real job descriptions, and gives you transparent,
              non-hallucinatory guidance.
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                variant="primary"
                size="lg"
                onClick={onEnterApp}
                icon={<ArrowRight size={17} strokeWidth={1.5} />}
                className="w-full sm:w-auto justify-center text-base px-6"
              >
                Get Started
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => scrollToSection("verification-model")}
                className="w-full sm:w-auto justify-center text-base px-6"
              >
                Inspect Verification Model
              </Button>
            </div>
          </div>

          {/* Right: Live Evidence Verification Ledger Preview */}
          <div className="lg:col-span-6">
            <div className="bg-surface-canvas border border-border-subtle rounded-lg shadow-popover overflow-hidden">
              {/* Dossier Window Header */}
              <div className="px-5 py-3.5 border-b border-border-subtle bg-surface-subtle flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-content-secondary font-mono truncate">
                  <GitBranch size={15} strokeWidth={1.5} className="text-content-muted shrink-0" />
                  <span className="truncate">Target: Senior Full Stack Engineer</span>
                </div>
                <span className="text-sm font-mono font-medium text-brand-dark tabular-nums shrink-0">
                  78% Verified Fit
                </span>
              </div>

              {/* Claimed vs Demonstrated Rows */}
              <div className="divide-y divide-border-subtle">
                {SAMPLE_VERIFICATION_ROWS.map((row) => (
                  <div key={row.skill} className="px-5 py-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[15px] font-medium text-content-primary truncate">
                          {row.skill}
                        </span>
                        <Badge variant={row.variant}>{row.status}</Badge>
                      </div>
                      <span className="text-sm font-mono tabular-nums text-content-secondary shrink-0">
                        {row.confidence}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[13px] text-content-muted truncate">{row.evidence}</span>
                      <div className="w-24 h-1.5 bg-surface-muted rounded-sm overflow-hidden shrink-0">
                        <div className={`h-full ${row.barColor}`} style={{ width: row.barWidth }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Grounded Bullet Diff Preview */}
              <div className="p-5 bg-surface-subtle border-t border-border-subtle space-y-2.5">
                <div className="text-sm font-medium text-content-secondary">
                  Truth-checked resume revision
                </div>
                <div className="diff-container text-[13px]">
                  <div className="diff-original">
                    - Built backend APIs and worked on PostgreSQL database performance.
                  </div>
                  <div className="diff-improved">
                    + Engineered Express REST APIs with indexed PostgreSQL queries and Zod schema validation.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet 5-Step Pipeline Strip */}
        <section id="how-it-works" className="py-16 border-b border-border-subtle">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-8">
            <h2 className="text-2xl sm:text-[32px] font-medium tracking-[-0.02em] text-content-primary">
              How SkillTwin evaluates career readiness
            </h2>
            <span className="text-sm text-content-muted">
              Deterministic pipeline · Zero invented metrics
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-border-subtle rounded-lg bg-surface-canvas divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
            {PIPELINE_STEPS.map((item) => (
              <div key={item.step} className="p-5 flex flex-col gap-2">
                <span className="font-mono text-sm text-brand-blue tabular-nums">{item.step}</span>
                <h3 className="text-base font-semibold text-content-primary">{item.title}</h3>
                <p className="text-sm text-content-secondary leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Workspace Capabilities Showcase */}
        <section id="capabilities" className="py-16 border-b border-border-subtle">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-[32px] font-medium tracking-[-0.02em] text-content-primary mb-3">
              Built for evidence-first engineering careers
            </h2>
            <p className="text-base sm:text-lg text-content-secondary leading-relaxed">
              Every module in the workspace keeps your resume claims, repository proof, and interview preparation tied to verifiable artifacts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {WORKSPACE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.id}
                  className="bg-surface-canvas border border-border-subtle rounded-lg p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-content-primary">
                        <Icon size={18} strokeWidth={1.5} className="text-brand-blue shrink-0" />
                        <h3 className="text-lg font-semibold">{cap.title}</h3>
                      </div>
                      <span className="text-xs font-mono text-content-muted px-2 py-0.5 rounded-sm bg-surface-muted border border-border-subtle">
                        {cap.tag}
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
                      {cap.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-[13px] text-content-muted">
                    {cap.highlights.map((item) => (
                      <span key={item} className="inline-flex items-center gap-1.5">
                        <CheckCircle2 size={14} strokeWidth={1.5} className="text-status-success shrink-0" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Asymmetric Principles & Assessment Breakdown */}
        <section id="verification-model" className="py-16 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 space-y-2.5">
              <div className="flex items-center gap-2.5 text-content-primary">
                <Code2 size={18} strokeWidth={1.5} className="text-content-secondary" />
                <h3 className="text-base sm:text-lg font-semibold">Claimed vs. Demonstrated Skills</h3>
              </div>
              <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
                Anyone can list Docker or Testing in a skills section. SkillTwin inspects project bullets,
                architecture, and GitHub codebase evidence to assign honest proficiency levels.
              </p>
            </div>

            <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 space-y-2.5">
              <div className="flex items-center gap-2.5 text-content-primary">
                <FileSearch size={18} strokeWidth={1.5} className="text-content-secondary" />
                <h3 className="text-base sm:text-lg font-semibold">Zero-Hallucination Optimization</h3>
              </div>
              <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
                Never fabricates percentages or unpracticed tools. Proposes grounded bullet improvements
                and flags exactly where missing evidence must be built first.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface-canvas border border-border-subtle rounded-lg p-6 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-4 border-b border-border-subtle">
              <div>
                <div className="flex items-center gap-2">
                  <GitCompare size={18} strokeWidth={1.5} className="text-content-secondary" />
                  <h3 className="text-base sm:text-lg font-semibold text-content-primary">
                    Deterministic 5-Tier Gap Engine
                  </h3>
                </div>
                <p className="text-sm text-content-secondary mt-1">
                  Transparent requirement classification rather than opaque scoring
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={onEnterApp}>
                Analyze Your Resume
              </Button>
            </div>

            <div className="divide-y divide-border-subtle">
              <div className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={17} strokeWidth={1.5} className="text-status-success shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm sm:text-[15px] font-semibold text-content-primary">React.js</div>
                    <div className="text-sm text-content-secondary mt-0.5">
                      Listed in resume and corroborated across two production projects.
                    </div>
                  </div>
                </div>
                <Badge variant="match">Match · Strong</Badge>
              </div>

              <div className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={17} strokeWidth={1.5} className="text-status-warning shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm sm:text-[15px] font-semibold text-content-primary">Docker</div>
                    <div className="text-sm text-content-secondary mt-0.5">
                      Claimed in skills list, but containerfiles or orchestration are not demonstrated.
                    </div>
                  </div>
                </div>
                <Badge variant="partial">Weak Evidence</Badge>
              </div>

              <div className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <XCircle size={17} strokeWidth={1.5} className="text-status-error shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm sm:text-[15px] font-semibold text-content-primary">Automated Testing</div>
                    <div className="text-sm text-content-secondary mt-0.5">
                      Required for target role; unit or integration test suites are missing from evidence.
                    </div>
                  </div>
                </div>
                <Badge variant="gap">Critical Gap</Badge>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Call to Action */}
        <section className="pt-16">
          <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-[30px] font-medium tracking-[-0.02em] text-content-primary">
                Benchmark your resume against a real role
              </h2>
              <p className="text-base text-content-secondary leading-relaxed">
                Upload a PDF or paste your current resume to inspect claimed versus verified competencies and compile a clean LaTeX resume.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <Button
                variant="primary"
                size="lg"
                onClick={onEnterApp}
                icon={<ArrowRight size={17} strokeWidth={1.5} />}
                className="text-base px-6"
              >
                Open SkillTwin Workspace
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Structured Full Footer with Policies */}
      <footer id="policies" className="border-t border-border-subtle bg-surface-canvas" data-testid="landing-footer">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-sm bg-brand-blue flex items-center justify-center text-white shrink-0">
                <Terminal size={15} strokeWidth={1.5} />
              </div>
              <span className="text-lg font-semibold tracking-tight text-content-primary">
                Skill<span className="text-brand-blue">Twin</span>
              </span>
            </div>
            <p className="text-sm text-content-secondary leading-relaxed max-w-sm">
              Evidence-based developer career intelligence. Grounded skill matrices, gap diagnostics, ATS LaTeX resumes, and verifiable public profiles.
            </p>
            <div className="pt-1 text-sm text-content-muted">
              Contact:{" "}
              <a href="mailto:support@skilltwin.dev" className="text-content-primary hover:underline font-medium">
                support@skilltwin.dev
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-content-primary">Platform</h3>
            <ul className="space-y-2 text-sm text-content-secondary">
              <li>
                <button type="button" onClick={() => scrollToSection("how-it-works")} className="hover:text-content-primary transition-colors">
                  How it works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("capabilities")} className="hover:text-content-primary transition-colors">
                  Capabilities
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("verification-model")} className="hover:text-content-primary transition-colors">
                  Verification Model
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors">
                  Sign In
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-content-primary">Workspace</h3>
            <ul className="space-y-2 text-sm text-content-secondary">
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors">
                  Skill Matrix
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors">
                  LaTeX Resume Studio
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors">
                  GitHub Evidence
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors">
                  Public Twin Dossier
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-content-primary">Legal &amp; Policies</h3>
            <ul className="space-y-2 text-sm text-content-secondary">
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("privacy")}
                  className="hover:text-content-primary transition-colors"
                  data-testid="footer-privacy-link"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("terms")}
                  className="hover:text-content-primary transition-colors"
                  data-testid="footer-terms-link"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("cookies")}
                  className="hover:text-content-primary transition-colors"
                  data-testid="footer-cookies-link"
                >
                  Cookie &amp; Session Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("ai_policy")}
                  className="hover:text-content-primary transition-colors"
                  data-testid="footer-ai-policy-link"
                >
                  AI &amp; Evidence Transparency
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border-subtle">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-content-muted">
            <span>© 2026 SkillTwin. All rights reserved.</span>
            <div className="flex items-center gap-4 flex-wrap">
              <button type="button" onClick={() => openPolicy("privacy")} className="hover:text-content-primary transition-colors">
                Privacy
              </button>
              <button type="button" onClick={() => openPolicy("terms")} className="hover:text-content-primary transition-colors">
                Terms
              </button>
              <button type="button" onClick={() => openPolicy("cookies")} className="hover:text-content-primary transition-colors">
                Cookies
              </button>
              <button type="button" onClick={() => openPolicy("ai_policy")} className="hover:text-content-primary transition-colors">
                AI Transparency
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
