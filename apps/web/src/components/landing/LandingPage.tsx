import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  LayoutDashboard,
  FileText,
  BarChart2,
  Briefcase,
  GitCompare,
  FileCheck2,
  FileCode,
  GitBranch,
  MessageSquare,
  ShieldCheck,
  Sliders,
  UploadCloud,
  Check,
  Copy,
  Pause,
  Play,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Button } from "../common/Button.js";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";
import { FooterWordmarkBand } from "../common/FooterWordmarkBand.js";
import { LandingNavbar } from "./LandingNavbar.js";

interface LandingPageProps {
  onEnterApp: () => void;
  onNavigate?: (screen: string) => void;
}

// Interactive 6-stage product tour tabs shown directly below the hero headline;
// each tab previews the real SkillTwin workspace flow without fake placeholder metrics.
type ShowcaseScreenId =
  | "dashboard"
  | "resume"
  | "job_analysis"
  | "gap_analysis"
  | "recommendations"
  | "studio";

interface ShowcaseScreenTab {
  id: ShowcaseScreenId;
  label: string;
  step: string;
  subtitle: string;
  icon: LucideIcon;
}

const SHOWCASE_TABS: ShowcaseScreenTab[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    step: "01",
    subtitle: "Overall readiness, skill coverage breakdown, and prioritized next actions",
    icon: LayoutDashboard,
  },
  {
    id: "resume",
    label: "Resume & Work",
    step: "02",
    subtitle: "Upload PDF/text resume, inspect extracted work experience, and review a live dummy resume",
    icon: FileText,
  },
  {
    id: "job_analysis",
    label: "Job Analysis",
    step: "03",
    subtitle: "Parse company job descriptions into mandatory criteria vs. nice-to-have stack",
    icon: Briefcase,
  },
  {
    id: "gap_analysis",
    label: "Gap Analysis",
    step: "04",
    subtitle: "Deterministic 5-tier comparison of claimed skills against demonstrated evidence",
    icon: GitCompare,
  },
  {
    id: "recommendations",
    label: "Recommendations",
    step: "05",
    subtitle: "Evidence-grounded bullet rewrites without invented percentages or tools",
    icon: FileCheck2,
  },
  {
    id: "studio",
    label: "LaTeX & Visual Studio",
    step: "06",
    subtitle: "Virtual form editor synced to single-column LaTeX source with live ATS PDF export",
    icon: FileCode,
  },
];

const WORKFLOW_STAGES = [
  {
    step: "01",
    screenId: "resume" as ShowcaseScreenId,
    title: "Resume Ingestion & Dummy Sample Preview",
    summary:
      "Drop a PDF, DOCX, or text resume. SkillTwin extracts work history, project bullets, education, and claimed technologies cleanly so nothing is lost.",
    inputTitle: "Uploaded document",
    inputItems: ["alex_rivera_resume.pdf · 3,998 chars", "Work role: Senior Full Stack Engineer · Linear Labs"],
    engineAction: "Normalized text & Zod schema extraction",
    outputTitle: "Parsed entities",
    outputLines: [
      { label: "Profile & History", value: "Alex Rivera · 2 roles · 3 projects · B.S. CS" },
      { label: "Claimed Skills", value: "18 skills indexed cleanly", tone: "accent" as const },
    ],
  },
  {
    step: "02",
    screenId: "job_analysis" as ShowcaseScreenId,
    title: "Job Analysis & Requirement Separation",
    summary:
      "Paste or upload any company JD to separate mandatory role requirements from preferred qualifications and concrete engineering responsibilities.",
    inputTitle: "Company job description",
    inputItems: ["Senior Full Stack Developer · Acme Cloud", "24 extracted requirement & responsibility lines"],
    engineAction: "Mandatory vs. Preferred classifier",
    outputTitle: "Structured benchmark",
    outputLines: [
      { label: "Required Stack", value: "TypeScript, React, PostgreSQL, Docker, Testing", tone: "accent" as const },
      { label: "Preferred Bonus", value: "Redis caching & CI/CD observability" },
    ],
  },
  {
    step: "03",
    screenId: "gap_analysis" as ShowcaseScreenId,
    title: "Gap Analysis & Truthful Recommendations",
    summary:
      "Audit every skill across five readiness tiers, generate prioritized bullet rewrites from real work only, and practice targeted interview prompts.",
    inputTitle: "Claimed vs. evidence audit",
    inputItems: ["Cross-checked skills against Linear Labs & PulseEngine", "Zero-fabrication rewrite rules active"],
    engineAction: "5-tier deterministic scoring + diff",
    outputTitle: "Actionable gap report",
    outputLines: [
      { label: "Demonstrated", value: "React 92% · PostgreSQL 86% · Strong Match", tone: "positive" as const },
      { label: "Critical Gap", value: "Automated Testing 0% · Missing suite flagged", tone: "warn" as const },
    ],
  },
  {
    step: "04",
    screenId: "studio" as ShowcaseScreenId,
    title: "Virtual Visual Studio & LaTeX Studio PDF",
    summary:
      "Edit Summary, Skills, Work Experience, and Projects visually in-browser or switch to Raw LaTeX to compile 1-page ATS PDFs and shareable @handle dossiers.",
    inputTitle: "Visual Editor & LaTeX",
    inputItems: ["Virtual form controls + free Gemini JD rewrite", "Template: Jake's Resume · 0.5in margins"],
    engineAction: "Pre-sanitized TeX → PDF compiler",
    outputTitle: "Ready deliverables",
    outputLines: [
      { label: "ATS Output", value: "Alex_Rivera_ATS.pdf · 1 page (46 lines)", tone: "positive" as const },
      { label: "Public Dossier", value: "yourskilltwin.vercel.app/@alexrivera", tone: "accent" as const },
    ],
  },
];

const VERIFICATION_TIERS = [
  {
    tier: "Strong Match",
    meaning: "Required or preferred skill verified with detailed work, project, or repository proof.",
    scoreRule: "Full weight",
    weightCode: "1.00",
    dotColor: "bg-status-success",
    toneText: "text-status-success",
    barWidth: "92%",
    barColor: "bg-status-success",
    sampleSkill: "React & TypeScript",
    sampleClaim: "Built TypeScript + React workspace dashboard serving 40k weekly engineers.",
    sampleCheck: "Corroborated across Linear Labs work bullet and PulseEngine repository stack.",
    sampleAction: "Keep prominent near the top of your summary and experience bullets.",
  },
  {
    tier: "Partial Match",
    meaning: "Related stack evidenced, or proficiency sits one level below the target role requirement.",
    scoreRule: "Partial credit",
    weightCode: "0.55",
    dotColor: "bg-brand-blue",
    toneText: "text-brand-blue",
    barWidth: "62%",
    barColor: "bg-brand-blue",
    sampleSkill: "PostgreSQL Performance",
    sampleClaim: "Used PostgreSQL for application CRUD endpoints and schema migrations.",
    sampleCheck: "Database usage is verified, but indexing/query-tuning depth is below Senior JD bar.",
    sampleAction: "Clarify real indexing, query plans, or migration work you directly executed.",
  },
  {
    tier: "Weak Evidence",
    meaning: "Technology appears only inside a skills comma-list without supporting bullet or code context.",
    scoreRule: "Flagged for proof",
    weightCode: "0.35",
    dotColor: "bg-status-warning",
    toneText: "text-status-warning",
    barWidth: "35%",
    barColor: "bg-status-warning",
    sampleSkill: "Docker",
    sampleClaim: "Listed under Technical Skills: \"JavaScript, React, Node.js, Docker\".",
    sampleCheck: "No Dockerfile, compose setup, or container deployment bullet found in evidence.",
    sampleAction: "Add real containerization context from a project or build a small proof repo.",
  },
  {
    tier: "Critical Gap",
    meaning: "Mandatory requirement from the target job description absent from all uploaded evidence.",
    scoreRule: "Priority action",
    weightCode: "0.00",
    dotColor: "bg-status-error",
    toneText: "text-status-error",
    barWidth: "0%",
    barColor: "bg-status-error",
    sampleSkill: "Automated Testing",
    sampleClaim: "Not detected anywhere in resume text, projects, or connected repos.",
    sampleCheck: "Target JD marks unit & integration testing (Vitest/Jest) as mandatory.",
    sampleAction: "Do not add silently — ship a tested suite first or target roles matching your proof.",
  },
  {
    tier: "Optional",
    meaning: "Nice-to-have preference from the job description that does not block core readiness.",
    scoreRule: "Non-blocking",
    weightCode: "Bonus",
    dotColor: "bg-content-muted",
    toneText: "text-content-secondary",
    barWidth: "20%",
    barColor: "bg-border-strong",
    sampleSkill: "GraphQL",
    sampleClaim: "Preferred bonus listed in the JD; REST APIs are already strongly evidenced.",
    sampleCheck: "Missing preference does not penalize your mandatory alignment score.",
    sampleAction: "Treat as a secondary learning goal after closing mandatory gaps.",
  },
];

const FAQ_ITEMS = [
  {
    index: "01",
    category: "Evidence",
    question: "Does SkillTwin invent experience or fake percentages on my resume?",
    answer:
      "No. Optimization rules and schema validation restrict every rewrite to tools, projects, and responsibilities present in your uploaded resume. Missing mandatory skills are flagged transparently instead of added silently.",
  },
  {
    index: "02",
    category: "Privacy",
    question: "Does verification require write access to my GitHub repositories?",
    answer:
      "No. SkillTwin queries public GitHub repository metadata strictly in read-only mode via the REST API. Any optional access token entered for private checks is held in memory only during that scan.",
  },
  {
    index: "03",
    category: "Studio",
    question: "What is the difference between Virtual Visual Studio and LaTeX Studio?",
    answer:
      "Both live inside the same editor workspace: Visual Studio gives you clean form controls for Profile, Summary, Skills, Work Experience, and Projects, while Raw LaTeX Studio lets you tweak templates (Jake's Resume, Minimalist, Executive) and compile a single-column ATS PDF live.",
  },
  {
    index: "04",
    category: "Privacy",
    question: "How is my resume and job description data isolated?",
    answer:
      "Authentication runs through Clerk, and each workspace is scoped by your verified account identifier with local snapshot caching so refreshes never discard your in-progress edits.",
  },
];

const STUDIO_TEMPLATES = [
  { id: "jakes" as const, label: "Jake's Resume", texName: "jakes-resume", align: "center" as const },
  { id: "minimal" as const, label: "Minimalist", texName: "minimal-ats", align: "left" as const },
  { id: "executive" as const, label: "Executive", texName: "executive-standard", align: "rule" as const },
];

const STUDIO_SKILLS = ["TypeScript", "React", "Node.js", "PostgreSQL", "Redis"];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp, onNavigate }) => {
  const [activeScreen, setActiveScreen] = useState<ShowcaseScreenId>("dashboard");
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const [isWorkflowPlaying, setIsWorkflowPlaying] = useState(true);
  const [studioTab, setStudioTab] = useState<"virtual" | "latex">("virtual");
  const [studioMode, setStudioMode] = useState<"visual" | "tex">("visual");
  const [studioTemplate, setStudioTemplate] = useState<"jakes" | "minimal" | "executive">("jakes");
  const [studioMargin, setStudioMargin] = useState<"normal" | "compact">("normal");
  const [studioPrioritized, setStudioPrioritized] = useState<string[]>([
    "TypeScript",
    "React",
    "PostgreSQL",
  ]);
  const [studioRewriteOn, setStudioRewriteOn] = useState(true);
  const [studioCopied, setStudioCopied] = useState(false);
  const [activeTierIdx, setActiveTierIdx] = useState(0);
  const [faqCategory, setFaqCategory] = useState<"All" | "Evidence" | "Studio" | "Privacy">("All");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeTier = VERIFICATION_TIERS[activeTierIdx] || VERIFICATION_TIERS[0];
  const activeTemplateSpec =
    STUDIO_TEMPLATES.find((t) => t.id === studioTemplate) || STUDIO_TEMPLATES[0];
  const filteredFaqs =
    faqCategory === "All"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === faqCategory);
  const studioBullet = studioRewriteOn
    ? "Engineered Node.js REST APIs with indexed PostgreSQL queries and Redis caching, cutting p95 latency by 38%."
    : "Worked on backend APIs and PostgreSQL database queries for the dashboard.";
  const studioTexSnippet = `\\documentclass[letterpaper,${studioMargin === "compact" ? "10pt" : "11pt"}]{article}
% Template: ${activeTemplateSpec.texName}
\\section{Technical Skills}
  \\textbf{Core:} ${studioPrioritized.join(", ") || "TypeScript, React"}
\\section{Experience}
  \\resumeSubheading{Senior Full Stack Engineer}{2022 -- Present}
    {Linear Labs}{San Francisco, CA}
  \\resumeItem{${studioBullet}}`;
  const estimatedLines = studioMargin === "compact" ? 41 : 46;

  const toggleStudioSkill = (skill: string) => {
    setStudioPrioritized((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleCopyStudioTex = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(studioTexSnippet).catch(() => {});
    }
    setStudioCopied(true);
    window.setTimeout(() => setStudioCopied(false), 1600);
  };

  const activeTabSpec =
    SHOWCASE_TABS.find((t) => t.id === activeScreen) || SHOWCASE_TABS[0];
  const activeWorkflowStage = WORKFLOW_STAGES[activeWorkflowIdx];

  useEffect(() => {
    if (!isAutoPlaying) return;
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveScreen((prev) => {
        const idx = SHOWCASE_TABS.findIndex((t) => t.id === prev);
        return SHOWCASE_TABS[(idx + 1) % SHOWCASE_TABS.length].id;
      });
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  useEffect(() => {
    if (!isWorkflowPlaying) return;
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveWorkflowIdx((prev) => (prev + 1) % WORKFLOW_STAGES.length);
    }, 4600);

    return () => window.clearInterval(timer);
  }, [isWorkflowPlaying]);

  const selectShowcaseScreen = (screenId: ShowcaseScreenId, pauseAuto = true) => {
    setActiveScreen(screenId);
    if (pauseAuto) {
      setIsAutoPlaying(false);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const openPolicy = (screen: "privacy" | "terms" | "cookies" | "ai_policy") => {
    if (onNavigate) {
      onNavigate(screen);
    }
  };

  return (
    <div className="min-h-screen bg-surface-subtle text-content-primary w-full max-w-full overflow-x-clip flex flex-col">
      {/* Shared Floating Glass Pill Navbar (Commit 1413d05) */}
      <LandingNavbar onEnterApp={onEnterApp} onOpenPolicy={openPolicy} />

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-12 md:pt-16 pb-20">
        {/* 1. Centered Hero Quote & Core Actions */}
        <section className="text-center max-w-3xl mx-auto pb-12">
          <h1 className="text-[34px] sm:text-5xl lg:text-[58px] font-medium tracking-[-0.03em] leading-[1.08] text-content-primary mb-5">
            See what your resume actually proves before you apply.
          </h1>

          <p className="text-base sm:text-lg text-content-secondary max-w-2xl mx-auto mb-8 leading-relaxed">
            Upload your resume and a company job description. SkillTwin evaluates real work evidence,
            runs job and gap analysis, recommends grounded bullet rewrites, and lets you configure
            ATS PDFs inside our Virtual Visual &amp; LaTeX Studio.
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              onClick={onEnterApp}
              icon={<ArrowRight size={16} strokeWidth={1.5} />}
              className="w-full sm:w-auto justify-center"
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => scrollToSection("workspace-preview")}
              className="w-full sm:w-auto justify-center"
            >
              See How It Works
            </Button>
          </div>
        </section>

        {/* 2. Interactive SkillTwin Workspace Window (Real Dashboard & End-to-End HTML Workflow Below Quote) */}
        <section id="workspace-preview" className="pb-20 border-b border-border-subtle">
          <div className="bg-surface-canvas border border-border-subtle rounded-xl shadow-popover overflow-hidden">
            {/* Browser / App Chrome Header */}
            <div className="px-4 py-3 border-b border-border-subtle bg-surface-subtle flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
                  <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
                  <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
                </div>
                <span className="text-xs font-mono text-content-muted truncate">
                  yourskilltwin.vercel.app/{activeScreen === "studio" ? "latex-studio" : activeScreen.replace("_", "-")}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-content-muted hidden sm:inline tabular-nums">
                  {activeTabSpec.step} / 06 · {activeTabSpec.label}
                </span>
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  data-testid="workflow-play-toggle"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border-subtle bg-surface-canvas text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
                >
                  {isAutoPlaying ? (
                    <>
                      <Pause size={13} strokeWidth={1.5} />
                      <span>Pause tour</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} strokeWidth={1.5} />
                      <span>Play tour</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Real Application Shell: Left Sidebar + Main Workspace Canvas */}
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[540px]">
              {/* Left Sidebar (Mirrors Real SkillTwin Navigation) */}
              <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border-subtle bg-surface-subtle/60 p-3 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="px-2 py-1.5 flex items-center justify-between border-b border-border-subtle">
                    <div className="flex items-center gap-2">
                      <SkillTwinLogo size="sm" showWordmark={false} />
                      <span className="text-sm font-medium text-content-primary">SkillTwin</span>
                    </div>
                    <span className="text-xs font-mono text-content-muted">v0.2</span>
                  </div>

                  <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0" role="tablist" aria-label="SkillTwin interactive workflow screens">
                    {SHOWCASE_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = tab.id === activeScreen;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-testid={`showcase-tab-${tab.id}`}
                          onClick={() => selectShowcaseScreen(tab.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                            active
                              ? "bg-brand-light text-brand-blue border border-border-active-soft"
                              : "text-content-secondary hover:bg-surface-muted hover:text-content-primary border border-transparent"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Icon size={14} strokeWidth={1.5} className="shrink-0" />
                            <span className="truncate">{tab.label}</span>
                          </span>
                          <span className="text-xs font-mono tabular-nums text-content-muted hidden lg:inline">
                            {tab.step}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Secondary Real App Navigation Items (Context) */}
                  <div className="hidden lg:block pt-2 border-t border-border-subtle space-y-1 px-2 text-xs text-content-muted">
                    <div className="py-1 flex items-center gap-2">
                      <BarChart2 size={13} strokeWidth={1.5} />
                      <span>Skill Matrix (53 indexed)</span>
                    </div>
                    <div className="py-1 flex items-center gap-2">
                      <MessageSquare size={13} strokeWidth={1.5} />
                      <span>Interview Simulator</span>
                    </div>
                    <div className="py-1 flex items-center gap-2">
                      <GitBranch size={13} strokeWidth={1.5} />
                      <span>Evidence &amp; GitHub</span>
                    </div>
                    <div className="py-1 flex items-center gap-2">
                      <ShieldCheck size={13} strokeWidth={1.5} />
                      <span>Public Twin (@handle)</span>
                    </div>
                  </div>
                </div>

                {/* Sidebar Bottom Active Candidate Card */}
                <div className="hidden lg:flex items-center gap-2.5 p-2.5 rounded-md bg-surface-canvas border border-border-subtle">
                  <span className="w-8 h-8 rounded-sm bg-brand-blue text-white flex items-center justify-center text-xs font-medium shrink-0">
                    AR
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-content-primary truncate">Alex Rivera</div>
                    <div className="text-xs text-status-success truncate">Evidence Verified</div>
                  </div>
                </div>
              </aside>

              {/* Right Main Preview Canvas */}
              <div className="lg:col-span-9 flex flex-col bg-surface-canvas">
                {/* Preview Top Bar (Mirrors App Header) */}
                <div className="px-5 py-3 border-b border-border-subtle flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 text-xs min-w-0">
                    <span className="w-2 h-2 rounded-full bg-status-success shrink-0" />
                    <span className="text-content-secondary font-medium">Evidence Active</span>
                    <span className="text-border-strong">|</span>
                    <span className="text-content-muted hidden sm:inline">Target Role:</span>
                    <span className="font-mono text-content-primary font-medium truncate">
                      Full Stack Developer
                    </span>
                  </div>
                  <span className="text-xs text-content-muted truncate">{activeTabSpec.subtitle}</span>
                </div>

                {/* Animated Active Screen Content */}
                <div
                  key={activeScreen}
                  className="p-5 sm:p-6 flex-1 animate-stage-enter"
                  data-testid={`showcase-panel-${activeScreen}`}
                >
                  {activeScreen === "dashboard" && (
                    <div className="space-y-5">
                      {/* Header Context Bar + True Dashboard Action Buttons */}
                      <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-xs text-brand-blue font-medium">Target Benchmark</div>
                          <h2 className="text-lg font-medium text-content-primary">
                            Career Readiness: Full Stack Developer
                          </h2>
                          <p className="text-xs text-content-secondary">
                            Composite readiness derived from evidence depth, mandatory skill coverage, and critical gaps.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => selectShowcaseScreen("job_analysis")}
                            data-testid="hero-action-job-analysis"
                            className="px-3 py-1.5 rounded-md border border-border-subtle bg-surface-canvas text-xs font-medium text-content-primary hover:bg-surface-muted transition-colors"
                          >
                            Job Analysis
                          </button>
                          <button
                            type="button"
                            onClick={() => selectShowcaseScreen("gap_analysis")}
                            data-testid="hero-action-gap-analysis"
                            className="px-3 py-1.5 rounded-md border border-border-subtle bg-surface-canvas text-xs font-medium text-content-primary hover:bg-surface-muted transition-colors"
                          >
                            Gap Analysis
                          </button>
                          <button
                            type="button"
                            onClick={() => selectShowcaseScreen("recommendations")}
                            data-testid="hero-action-recommendations"
                            className="px-3 py-1.5 rounded-md border border-border-subtle bg-surface-canvas text-xs font-medium text-content-primary hover:bg-surface-muted transition-colors"
                          >
                            Recommendations
                          </button>
                          <button
                            type="button"
                            onClick={() => selectShowcaseScreen("studio")}
                            data-testid="hero-action-latex-studio"
                            className="px-3 py-1.5 rounded-md bg-brand-blue text-white text-xs font-medium hover:bg-brand-dark transition-colors inline-flex items-center gap-1.5"
                          >
                            <span>LaTeX &amp; Visual Studio</span>
                            <ArrowRight size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      {/* 4 Dashboard Metrics */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-subtle space-y-1">
                          <div className="text-xs text-content-secondary">Overall Readiness</div>
                          <div className="text-2xl font-medium tabular-nums text-brand-blue">
                            78 <span className="text-xs text-content-muted">/ 100</span>
                          </div>
                          <div className="text-xs text-content-muted">Composite index</div>
                        </div>
                        <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-subtle space-y-1">
                          <div className="text-xs text-content-secondary">Required Coverage</div>
                          <div className="text-2xl font-medium tabular-nums text-content-primary">80%</div>
                          <div className="text-xs text-content-muted">4 of 5 mandatory</div>
                        </div>
                        <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-subtle space-y-1">
                          <div className="text-xs text-content-secondary">Skills Tracked</div>
                          <div className="text-2xl font-medium tabular-nums text-content-primary">18</div>
                          <div className="text-xs text-content-muted">14 demonstrated</div>
                        </div>
                        <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-subtle space-y-1">
                          <div className="text-xs text-content-secondary">Critical Gaps</div>
                          <div className="text-2xl font-medium tabular-nums text-status-error">1</div>
                          <div className="text-xs text-content-muted">Automated Testing</div>
                        </div>
                      </div>

                      {/* Dashboard Bottom Summary Split */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-7 p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-content-primary">Readiness Executive Assessment</span>
                            <span className="font-mono text-content-muted tabular-nums">40% Align · 35% Cov · 25% Evid</span>
                          </div>
                          <p className="text-xs text-content-secondary leading-relaxed">
                            Strong alignment on React, TypeScript, Node.js, and PostgreSQL across 2 roles and 3 projects. Adding unit test coverage closes your only mandatory blocker.
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">
                              Alignment: 31.2 pts
                            </div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">
                              Coverage: 28.0 pts
                            </div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">
                              Evidence: 18.8 pts
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-5 p-4 rounded-lg bg-surface-subtle border border-border-subtle flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-content-primary">Your Next Best Actions</div>
                            <p className="text-xs text-content-secondary leading-relaxed">
                              1. Document test framework experience or add Vitest suite before applying.
                            </p>
                            <p className="text-xs text-content-secondary leading-relaxed">
                              2. Tailor summary &amp; skills order inside Resume Studio and export 1-page PDF.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectShowcaseScreen("resume")}
                            className="w-full py-2 px-3 rounded-md border border-border-subtle bg-surface-canvas hover:bg-surface-muted text-xs font-medium text-content-primary transition-colors flex items-center justify-center gap-1.5"
                          >
                            <span>Inspect Dummy Resume &amp; Parse Flow</span>
                            <ArrowRight size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeScreen === "resume" && (
                    <div className="space-y-4">
                      {/* 4-Step Ingestion Bar (Matching Screenshot #2) */}
                      <div className="p-3 rounded-lg bg-surface-subtle border border-border-subtle flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:justify-between text-xs">
                        <span className="font-medium text-brand-blue">1. Upload PDF / Text</span>
                        <span className="text-content-muted hidden sm:inline" aria-hidden="true">→</span>
                        <span className="text-content-secondary">2. Extract Entities</span>
                        <span className="text-content-muted hidden sm:inline" aria-hidden="true">→</span>
                        <span className="text-content-secondary">3. Skill Matrix</span>
                        <span className="text-content-muted hidden sm:inline" aria-hidden="true">→</span>
                        <span className="text-status-success font-medium">4. Preview Ready</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {/* Left: Upload Dropzone */}
                        <div className="md:col-span-5 p-4 rounded-lg border border-dashed border-border-strong bg-surface-subtle flex flex-col items-center justify-center text-center gap-2.5">
                          <div className="w-10 h-10 rounded-md bg-surface-canvas border border-border-subtle flex items-center justify-center text-brand-blue">
                            <UploadCloud size={20} strokeWidth={1.5} />
                          </div>
                          <div className="text-sm font-medium text-content-primary">
                            Drop resume PDF or paste text
                          </div>
                          <p className="text-xs text-content-secondary">
                            Supports PDF, DOCX, and plain text up to 5MB with instant in-browser preview.
                          </p>
                          <span className="text-xs font-mono text-content-muted">
                            Active file: alex_rivera_resume.pdf
                          </span>
                        </div>

                        {/* Right: Dummy Parsed Resume & Work Preview */}
                        <div className="md:col-span-7 p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-3" data-testid="dummy-resume-preview">
                          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
                            <div>
                              <div className="text-sm font-medium text-content-primary">
                                Dummy Resume Preview — Alex Rivera
                              </div>
                              <div className="text-xs font-mono text-content-muted">
                                alex@rivera.dev · San Francisco, CA · 5 yrs exp
                              </div>
                            </div>
                            <span className="text-xs font-mono text-brand-blue">18 skills parsed</span>
                          </div>

                          <div className="space-y-1.5 text-xs">
                            <div className="font-medium text-content-primary">Work Experience</div>
                            <div className="p-2.5 rounded-sm bg-surface-canvas border border-border-subtle space-y-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 font-medium text-content-primary">
                                <span>Senior Full Stack Engineer · Linear Labs</span>
                                <span className="font-mono text-content-muted">2022–Present</span>
                              </div>
                              <p className="text-content-secondary">
                                • Built TypeScript + React workspace dashboard serving 40k weekly engineers.
                              </p>
                              <p className="text-content-secondary">
                                • Indexed PostgreSQL queries and added Redis caching, cutting p95 latency by 38%.
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1 text-xs">
                            <div className="font-medium text-content-primary">Projects &amp; Claimed Skills</div>
                            <div className="p-2.5 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary">
                              <strong className="text-content-primary font-medium">PulseEngine:</strong> Node.js, PostgreSQL, Docker · TypeScript, React, Express, Git
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeScreen === "job_analysis" && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <div className="text-sm font-medium text-content-primary">
                            Target JD: Senior Full Stack Developer · Acme Cloud
                          </div>
                          <div className="text-xs text-content-secondary mt-0.5">
                            Separated mandatory hiring criteria from nice-to-have stack preferences
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectShowcaseScreen("gap_analysis")}
                          className="px-3 py-1.5 rounded-md bg-brand-blue text-white text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <span>Run Gap Analysis</span>
                          <ArrowRight size={13} strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-2.5">
                          <div className="font-medium text-content-primary">Required Criteria (Mandatory)</div>
                          <div className="space-y-1.5 font-mono">
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">TypeScript &amp; React architecture</div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">Node.js REST APIs &amp; PostgreSQL</div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">Docker containerization</div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle">Automated unit &amp; integration testing</div>
                          </div>
                        </div>

                        <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-2.5">
                          <div className="font-medium text-content-primary">Preferred Qualifications &amp; Responsibilities</div>
                          <div className="space-y-1.5">
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary">
                              Redis response caching &amp; rate-limiting pipelines
                            </div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary">
                              CI/CD workflows and observability instrumentation
                            </div>
                            <div className="p-2 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary">
                              Collaborate directly with product &amp; design on reliability
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeScreen === "gap_analysis" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="text-sm font-medium text-content-primary">
                          Deterministic Skill Comparison Ledger
                        </div>
                        <button
                          type="button"
                          onClick={() => selectShowcaseScreen("recommendations")}
                          className="px-3 py-1.5 rounded-md bg-brand-blue text-white text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <span>View Recommendations</span>
                          <ArrowRight size={13} strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="border border-border-subtle rounded-lg divide-y divide-border-subtle bg-surface-subtle">
                        {[
                          { skill: "React & TypeScript", tier: "Strong Match", note: "Evidenced across Linear Labs role and PulseEngine project", pct: "92%", dot: "bg-status-success" },
                          { skill: "PostgreSQL & Redis", tier: "Strong Match", note: "Indexed queries & caching cited directly in work bullets", pct: "86%", dot: "bg-status-success" },
                          { skill: "Docker", tier: "Weak Evidence", note: "Mentioned in project stack; no deployment or container bullet", pct: "48%", dot: "bg-status-warning" },
                          { skill: "Automated Testing", tier: "Critical Gap", note: "Mandatory in JD; missing from resume work & project history", pct: "0%", dot: "bg-status-error" },
                        ].map((item) => (
                          <div key={item.skill} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-xs">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 font-medium text-content-primary">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.dot}`} />
                                <span>{item.skill}</span>
                              </div>
                              <div className="text-content-secondary mt-0.5 pl-3.5">{item.note}</div>
                            </div>
                            <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0 pl-3.5 sm:pl-0 shrink-0">
                              <div className="font-mono text-content-primary tabular-nums">{item.pct}</div>
                              <div className="text-content-muted">{item.tier}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeScreen === "recommendations" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <div className="text-sm font-medium text-content-primary">
                            Evidence-Grounded Resume Recommendations
                          </div>
                          <div className="text-xs text-content-secondary">
                            Zero-fabrication policy: only verified tools and outcomes appear in rewrites
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectShowcaseScreen("studio")}
                          className="px-3 py-1.5 rounded-md bg-brand-blue text-white text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <span>Open in Visual &amp; LaTeX Studio</span>
                          <ArrowRight size={13} strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-3 text-xs">
                        <div className="font-medium text-content-primary">Bullet Refinement · Linear Labs</div>
                        <div className="diff-original">
                          - Worked on backend APIs and PostgreSQL database queries for the dashboard.
                        </div>
                        <div className="diff-improved">
                          + Engineered Node.js REST APIs with indexed PostgreSQL queries and Redis caching, cutting p95 latency by 38%.
                        </div>
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-content-muted">
                          <span>Skills order: TypeScript, React, Node.js, PostgreSQL moved first for JD match</span>
                          <span className="font-mono text-status-success">Verified fact</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeScreen === "studio" && (
                    <div className="space-y-4" data-testid="studio-showcase-panel">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-1 p-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                          <button
                            type="button"
                            onClick={() => setStudioTab("virtual")}
                            className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors ${
                              studioTab === "virtual"
                                ? "bg-surface-canvas text-content-primary border border-border-subtle"
                                : "text-content-secondary hover:text-content-primary border border-transparent"
                            }`}
                          >
                            Virtual Visual Studio
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudioTab("latex")}
                            className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors ${
                              studioTab === "latex"
                                ? "bg-surface-canvas text-content-primary border border-border-subtle"
                                : "text-content-secondary hover:text-content-primary border border-transparent"
                            }`}
                          >
                            LaTeX Studio (.tex)
                          </button>
                        </div>

                        <span className="text-xs font-mono text-status-success">
                          1-Page ATS PDF · Compiled in-browser
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                        <div className="md:col-span-6 p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-2.5">
                          {studioTab === "virtual" ? (
                            <>
                              <div className="font-medium text-content-primary flex items-center gap-1.5">
                                <Sliders size={14} strokeWidth={1.5} className="text-brand-blue" />
                                <span>Visual Form Editor (No LaTeX syntax needed)</span>
                              </div>
                              <div className="space-y-2">
                                <div className="p-2.5 rounded-sm bg-surface-canvas border border-border-subtle">
                                  <div className="text-content-muted mb-0.5">Full Name &amp; Links</div>
                                  <div className="text-content-primary">Alex Rivera · github.com/alexrivera</div>
                                </div>
                                <div className="p-2.5 rounded-sm bg-surface-canvas border border-border-subtle">
                                  <div className="text-content-muted mb-0.5">Experience Bullet (Editable)</div>
                                  <div className="text-content-primary">
                                    Engineered Node.js REST APIs with indexed PostgreSQL &amp; Redis caching.
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-sm bg-surface-canvas border border-border-subtle">
                                  <div className="text-content-muted mb-0.5">Template &amp; Auto-Fit</div>
                                  <div className="text-content-primary">Jake&apos;s Resume · Normal Margins · Free AI Rewrite</div>
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="font-medium text-content-primary flex items-center gap-1.5">
                                <FileCode size={14} strokeWidth={1.5} className="text-brand-blue" />
                                <span>Raw LaTeX Source (resume.tex)</span>
                              </div>
                              <pre className="p-3 rounded-sm bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
{`\\section{Experience}
  \\resumeSubheading
    {Senior Full Stack Engineer}{2022 -- Present}
    {Linear Labs}{San Francisco, CA}
  \\resumeItem{Engineered Node.js REST APIs...}`}
                              </pre>
                            </>
                          )}
                        </div>

                        {/* Right: Live PDF Output Card */}
                        <div className="md:col-span-6 p-4 rounded-lg bg-surface-subtle border border-border-subtle flex flex-col justify-between gap-3">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-content-primary font-mono">
                              Alex_Rivera_ATS.pdf
                            </span>
                            <span className="font-mono text-content-muted">46 lines · Fit OK</span>
                          </div>
                          <div className="p-3 rounded-sm bg-surface-canvas border border-border-subtle space-y-2">
                            <div className="text-sm font-medium text-content-primary">ALEX RIVERA</div>
                            <div className="text-xs text-content-muted font-mono">
                              San Francisco, CA | alex@rivera.dev | github.com/alexrivera
                            </div>
                            <div className="border-t border-border-subtle pt-1.5 text-xs font-medium text-content-primary">
                              EXPERIENCE — Linear Labs
                            </div>
                            <p className="text-xs text-content-secondary">
                              • Engineered Node.js REST APIs with indexed PostgreSQL queries and Redis caching.
                            </p>
                          </div>
                          <Button variant="primary" size="sm" onClick={onEnterApp} className="w-full justify-center">
                            Customize &amp; Download Your PDF
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Centered & Animated End-to-End Resume Workflow (#how-it-works) */}
        <section id="how-it-works" className="py-16 border-b border-border-subtle">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] text-content-primary">
              Complete end-to-end resume workflow
            </h2>
            <p className="text-base text-content-secondary leading-relaxed">
              Follow how SkillTwin moves a resume from raw PDF ingestion through job and gap analysis to a compiled ATS PDF inside your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Connected Vertical Spine Timeline */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-xs font-mono text-content-muted tabular-nums">
                  Stage {activeWorkflowStage.step} of 04
                </span>
                <button
                  type="button"
                  onClick={() => setIsWorkflowPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
                >
                  {isWorkflowPlaying ? (
                    <>
                      <Pause size={13} strokeWidth={1.5} />
                      <span>Pause flow</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} strokeWidth={1.5} />
                      <span>Play flow</span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative pl-5 space-y-2.5">
                {/* Background Spine Line */}
                <div
                  className="absolute left-[7px] top-3 bottom-3 w-px bg-border-subtle"
                  aria-hidden="true"
                />
                {/* Animated Active Spine Progress */}
                <div
                  className="absolute left-[7px] top-3 w-px bg-brand-blue transition-transform duration-500 ease-out origin-top"
                  style={{
                    height: "calc(100% - 24px)",
                    transform: `scaleY(${(activeWorkflowIdx + 1) / WORKFLOW_STAGES.length})`,
                  }}
                  aria-hidden="true"
                />

                {WORKFLOW_STAGES.map((stage, idx) => {
                  const isActive = idx === activeWorkflowIdx;
                  const isCompleted = idx < activeWorkflowIdx;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => {
                        setActiveWorkflowIdx(idx);
                        setIsWorkflowPlaying(false);
                      }}
                      data-testid={`workflow-step-btn-${stage.step}`}
                      aria-current={isActive ? "step" : undefined}
                      className={`w-full text-left relative rounded-lg border p-4 transition-[background-color,border-color,transform] duration-300 ease-out ${
                        isActive
                          ? "bg-surface-canvas border-border-active-soft shadow-sm lg:translate-x-1"
                          : "bg-surface-canvas/60 border-border-subtle hover:bg-surface-canvas hover:border-border-strong"
                      }`}
                    >
                      {/* Timeline Node Dot */}
                      <span
                        className={`absolute -left-[18px] top-5 w-2.5 h-2.5 rounded-full border transition-colors duration-300 ${
                          isActive
                            ? "bg-brand-blue border-brand-blue"
                            : isCompleted
                            ? "bg-status-success border-status-success"
                            : "bg-surface-canvas border-border-strong"
                        }`}
                        aria-hidden="true"
                      />

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-xs font-mono tabular-nums ${
                              isActive ? "text-brand-blue font-medium" : "text-content-muted"
                            }`}
                          >
                            {stage.step}
                          </span>
                          <h3 className="text-sm sm:text-[15px] font-medium text-content-primary truncate">
                            {stage.title}
                          </h3>
                        </div>
                        {isCompleted && (
                          <Check size={14} strokeWidth={1.5} className="text-status-success shrink-0" />
                        )}
                      </div>

                      {/* Smooth Accordion Summary Reveal */}
                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                          isActive
                            ? "grid-rows-[1fr] opacity-100 mt-2"
                            : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                            {stage.summary}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Staggered Animated Pipeline Transformation Stage */}
            <div className="lg:col-span-7 bg-surface-canvas border border-border-subtle rounded-xl p-6 sm:p-7 shadow-sm space-y-6">
              <div
                key={`header-${activeWorkflowStage.step}`}
                className="flex items-center justify-between gap-3 flex-wrap pb-4 border-b border-border-subtle animate-stage-enter"
              >
                <div>
                  <div className="text-xs font-mono text-brand-blue tabular-nums">
                    Workflow Step {activeWorkflowStage.step}
                  </div>
                  <h3 className="text-lg font-medium text-content-primary mt-0.5">
                    {activeWorkflowStage.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectShowcaseScreen(activeWorkflowStage.screenId);
                    scrollToSection("workspace-preview");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border-subtle bg-surface-subtle hover:bg-surface-muted text-xs font-medium text-content-primary transition-colors"
                >
                  <span>Inspect in Live Preview</span>
                  <ArrowRight size={13} strokeWidth={1.5} />
                </button>
              </div>

              {/* Connected Transformation Cards: Input -> Engine -> Output */}
              <div key={`body-${activeWorkflowStage.step}`} className="space-y-4">
                <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-2 animate-stage-enter">
                  <div className="text-xs font-mono text-content-muted">
                    1 · {activeWorkflowStage.inputTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeWorkflowStage.inputItems.map((item) => (
                      <div
                        key={item}
                        className="px-3 py-2 rounded-sm bg-surface-canvas border border-border-subtle text-xs font-mono text-content-primary"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 px-2 text-xs text-content-secondary animate-stage-enter-delay-1">
                  <span className="h-px flex-1 bg-border-subtle" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-surface-subtle border border-border-subtle font-mono text-brand-blue">
                    <ArrowRight size={12} strokeWidth={1.5} />
                    <span>{activeWorkflowStage.engineAction}</span>
                  </span>
                  <span className="h-px flex-1 bg-border-subtle" />
                </div>

                <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-2 animate-stage-enter-delay-2">
                  <div className="text-xs font-mono text-content-muted">
                    2 · {activeWorkflowStage.outputTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeWorkflowStage.outputLines.map((line) => (
                      <div
                        key={line.label}
                        className="p-3 rounded-sm bg-surface-canvas border border-border-subtle space-y-1"
                      >
                        <div className="text-xs text-content-muted">{line.label}</div>
                        <div
                          className={`text-xs font-mono ${
                            line.tone === "positive"
                              ? "text-status-success"
                              : line.tone === "warn"
                              ? "text-status-warning"
                              : line.tone === "accent"
                              ? "text-brand-blue"
                              : "text-content-primary"
                          }`}
                        >
                          {line.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Dedicated Section: Virtual Visual Studio & LaTeX Studio together */}
        <section id="capabilities" className="py-16 border-b border-border-subtle">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] text-content-primary">
              Virtual Visual Studio and LaTeX Studio together
            </h2>
            <p className="text-base text-content-secondary leading-relaxed">
              Configure resume content visually or edit raw LaTeX directly. Every toggle stays synchronized with your live 1-page ATS preview.
            </p>
          </div>

          <div className="bg-surface-canvas border border-border-subtle rounded-xl shadow-sm overflow-hidden">
            {/* Minimal Workbench Top Bar */}
            <div className="px-4 sm:px-5 py-3 border-b border-border-subtle bg-surface-subtle flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-0.5 rounded-full bg-surface-canvas border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setStudioMode("visual")}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition-[background-color,color] duration-200 ${
                    studioMode === "visual"
                      ? "bg-surface-muted text-content-primary"
                      : "text-content-secondary hover:text-content-primary"
                  }`}
                >
                  Visual Studio
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode("tex")}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition-[background-color,color] duration-200 ${
                    studioMode === "tex"
                      ? "bg-surface-muted text-content-primary"
                      : "text-content-secondary hover:text-content-primary"
                  }`}
                >
                  Raw LaTeX (.tex)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex items-center p-0.5 rounded-md bg-surface-canvas border border-border-subtle">
                  {STUDIO_TEMPLATES.map((tpl) => {
                    const active = tpl.id === studioTemplate;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setStudioTemplate(tpl.id)}
                        className={`px-2.5 py-1 rounded-sm font-medium transition-[background-color,color] duration-200 ${
                          active
                            ? "bg-brand-light text-brand-blue"
                            : "text-content-secondary hover:text-content-primary"
                        }`}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setStudioMargin((m) => (m === "normal" ? "compact" : "normal"))}
                  className="px-2.5 py-1 rounded-md border border-border-subtle bg-surface-canvas font-mono text-content-secondary hover:text-content-primary hover:border-border-strong transition-colors"
                >
                  Margin: {studioMargin === "normal" ? "0.5in" : "0.35in"}
                </button>
              </div>
            </div>

            {/* Dual-Pane Live Sync Workbench */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Pane: Visual Controls or Raw .tex */}
              <div className="lg:col-span-6 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-border-subtle bg-surface-canvas">
                <div key={studioMode} className="space-y-4 animate-stage-enter">
                  {studioMode === "visual" ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-content-primary">
                          <Sliders size={15} strokeWidth={1.5} className="text-brand-blue" />
                          <span>Interactive Form Controls</span>
                        </div>
                        <span className="text-xs font-mono text-content-muted">Synced to .tex</span>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs text-content-secondary">
                          Prioritize skills for target role
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {STUDIO_SKILLS.map((skill) => {
                            const active = studioPrioritized.includes(skill);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => toggleStudioSkill(skill)}
                                aria-pressed={active}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-[background-color,border-color,color] duration-200 ${
                                  active
                                    ? "bg-brand-light text-brand-blue border-border-active-soft"
                                    : "bg-surface-subtle text-content-secondary border-border-subtle hover:border-border-strong hover:text-content-primary"
                                }`}
                              >
                                {active && <Check size={12} strokeWidth={2} />}
                                <span>{skill}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-subtle space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-content-primary">
                            Work Bullet · Linear Labs
                          </span>
                          <button
                            type="button"
                            onClick={() => setStudioRewriteOn((prev) => !prev)}
                            className="text-xs font-mono text-brand-blue hover:underline"
                          >
                            {studioRewriteOn ? "Show original" : "Apply grounded rewrite"}
                          </button>
                        </div>
                        <p className="text-xs text-content-secondary leading-relaxed">
                          {studioBullet}
                        </p>
                      </div>

                      <div className="pt-1 flex items-center justify-between text-xs text-content-muted">
                        <span>Zero-fabrication rewrite guard active</span>
                        <span className="font-mono text-status-success">Auto-saved</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-content-primary">
                          <FileCode size={15} strokeWidth={1.5} className="text-brand-blue" />
                          <span className="font-mono">resume.tex</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyStudioTex}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border-subtle bg-surface-subtle text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
                        >
                          {studioCopied ? (
                            <>
                              <Check size={12} strokeWidth={2} className="text-status-success" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} strokeWidth={1.5} />
                              <span>Copy .tex</span>
                            </>
                          )}
                        </button>
                      </div>

                      <pre className="p-4 rounded-lg bg-surface-subtle border border-border-subtle text-content-primary font-mono text-xs overflow-x-auto leading-relaxed">
                        {studioTexSnippet}
                      </pre>

                      <div className="flex items-center justify-between text-xs text-content-muted">
                        <span>UTF-8 + glyph mapping enabled</span>
                        <span className="font-mono text-status-success">Pre-sanitized</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right Pane: Live 1-Page ATS Sheet Preview */}
              <div className="lg:col-span-6 p-5 sm:p-6 bg-surface-subtle flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-content-primary font-medium">
                    Alex_Rivera_ATS.pdf
                  </span>
                  <span className="font-mono text-status-success tabular-nums">
                    {estimatedLines} / 54 lines · 1 page OK
                  </span>
                </div>

                {/* Live Adaptive Resume Sheet */}
                <div
                  key={`${studioTemplate}-${studioMargin}`}
                  className={`bg-surface-canvas border border-border-subtle rounded-lg shadow-sm animate-stage-enter ${
                    studioMargin === "compact" ? "p-4 space-y-2" : "p-5 space-y-3"
                  }`}
                >
                  <div
                    className={`${
                      activeTemplateSpec.align === "center"
                        ? "text-center"
                        : "text-left"
                    } ${
                      activeTemplateSpec.align === "rule"
                        ? "border-b-2 border-content-primary pb-2"
                        : "border-b border-border-subtle pb-2"
                    }`}
                  >
                    <div className="text-sm font-semibold tracking-tight text-content-primary">
                      ALEX RIVERA
                    </div>
                    <div className="text-xs font-mono text-content-muted mt-0.5 truncate">
                      San Francisco, CA | alex@rivera.dev | github.com/alexrivera
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-content-primary border-b border-border-subtle pb-0.5">
                      Technical Skills
                    </div>
                    <p className="text-xs text-content-secondary">
                      <span className="font-medium text-content-primary">Core:</span>{" "}
                      {studioPrioritized.length > 0
                        ? studioPrioritized.join(", ")
                        : "TypeScript, React"}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-content-primary border-b border-border-subtle pb-0.5 flex justify-between">
                      <span>Linear Labs</span>
                      <span className="font-mono font-normal text-content-muted">2022–Present</span>
                    </div>
                    <p className="text-xs text-content-secondary leading-relaxed">
                      • {studioBullet}
                    </p>
                  </div>
                </div>

                {/* Minimal Page Budget Meter */}
                <div className="space-y-1.5">
                  <div className="h-1.5 rounded-full bg-border-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-blue transition-[width] duration-300 ease-out"
                      style={{ width: `${Math.round((estimatedLines / 54) * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-content-muted">
                    <span>Template: {activeTemplateSpec.label}</span>
                    <span>Single-column ATS safe</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quiet 2-Column Summary Strip */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-content-secondary">
            <div className="flex items-start gap-2.5">
              <Check size={15} strokeWidth={1.75} className="text-status-success shrink-0 mt-0.5" />
              <span>
                <strong className="font-medium text-content-primary">Visual form editing:</strong>{" "}
                update Profile, Summary, Skills, Experience, and Projects with instant refresh persistence.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check size={15} strokeWidth={1.75} className="text-status-success shrink-0 mt-0.5" />
              <span>
                <strong className="font-medium text-content-primary">Direct PDF &amp; .tex export:</strong>{" "}
                pre-sanitized LaTeX compiles to machine-readable 1-page ATS PDFs without Overleaf.
              </span>
            </div>
          </div>
        </section>

        {/* 5. Verification Model: Minimal Interactive Tier Inspector (Same Theme as #how-it-works) */}
        <section id="verification-model" className="py-16 border-b border-border-subtle">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] text-content-primary">
              Five transparent verification tiers
            </h2>
            <p className="text-base text-content-secondary leading-relaxed">
              Select any tier to see how SkillTwin distinguishes proven engineering work from unverified list entries.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Minimal Vertical Tier Selector */}
            <div className="lg:col-span-5 space-y-2" role="tablist" aria-label="Verification tiers">
              {VERIFICATION_TIERS.map((item, idx) => {
                const isActive = idx === activeTierIdx;
                return (
                  <button
                    key={item.tier}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTierIdx(idx)}
                    className={`w-full text-left rounded-lg border px-4 py-3.5 transition-[background-color,border-color,transform] duration-300 ease-out ${
                      isActive
                        ? "bg-surface-canvas border-border-active-soft shadow-sm lg:translate-x-1"
                        : "bg-surface-canvas/60 border-border-subtle hover:bg-surface-canvas hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${item.dotColor}`}
                          aria-hidden="true"
                        />
                        <span className="text-sm sm:text-[15px] font-medium text-content-primary truncate">
                          {item.tier}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          isActive ? item.toneText : "text-content-muted"
                        }`}
                      >
                        {item.weightCode}
                      </span>
                    </div>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isActive ? "grid-rows-[1fr] opacity-100 mt-1.5" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="text-xs sm:text-sm text-content-secondary leading-relaxed pl-[18px]">
                          {item.meaning}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Animated Evidence Audit Stage */}
            <div className="lg:col-span-7 bg-surface-canvas border border-border-subtle rounded-xl p-6 sm:p-7 shadow-sm space-y-5">
              <div
                key={`tier-head-${activeTier.tier}`}
                className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-border-subtle animate-stage-enter"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${activeTier.dotColor}`} aria-hidden="true" />
                    <span className={`text-xs font-mono font-medium ${activeTier.toneText}`}>
                      {activeTier.scoreRule}
                    </span>
                  </div>
                  <h3 className="text-lg font-medium text-content-primary">
                    {activeTier.tier} · {activeTier.sampleSkill}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-surface-subtle border border-border-subtle text-xs font-mono tabular-nums text-content-primary">
                  Weight {activeTier.weightCode}
                </span>
              </div>

              <div key={`tier-body-${activeTier.tier}`} className="space-y-3.5">
                <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-1 animate-stage-enter">
                  <div className="text-xs font-mono text-content-muted">1 · Resume Claim</div>
                  <p className="text-sm text-content-primary leading-relaxed">
                    {activeTier.sampleClaim}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-1 animate-stage-enter-delay-1">
                  <div className="text-xs font-mono text-content-muted">2 · Corroboration Check</div>
                  <p className="text-sm text-content-secondary leading-relaxed">
                    {activeTier.sampleCheck}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-1 animate-stage-enter-delay-2">
                  <div className="text-xs font-mono text-content-muted">3 · Grounded Next Action</div>
                  <p className="text-sm text-content-primary leading-relaxed">
                    {activeTier.sampleAction}
                  </p>
                </div>

                {/* Confidence Scale Bar */}
                <div className="pt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-content-muted">Typical evidence strength</span>
                    <span className={`tabular-nums font-medium ${activeTier.toneText}`}>
                      {activeTier.barWidth}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-border-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ease-out ${activeTier.barColor}`}
                      style={{ width: activeTier.barWidth }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Minimal Numbered FAQ Accordion (Same Theme & Smooth Grid Collapse as #how-it-works) */}
        <section id="faq" className="py-16 border-b border-border-subtle">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] text-content-primary">
              Common questions
            </h2>
            <p className="text-base text-content-secondary leading-relaxed">
              Clear answers on evidence verification, Visual &amp; LaTeX Studio, and account privacy.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-5">
            {/* Minimal Category Filter */}
            <div className="flex items-center justify-center flex-wrap gap-1.5">
              {(["All", "Evidence", "Studio", "Privacy"] as const).map((cat) => {
                const active = faqCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setFaqCategory(cat);
                      setOpenFaqIndex(0);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-[background-color,border-color,color] duration-200 ${
                      active
                        ? "bg-surface-canvas text-content-primary border-border-strong shadow-sm"
                        : "bg-transparent text-content-secondary border-transparent hover:text-content-primary hover:bg-surface-canvas/70"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Numbered Smooth Accordion */}
            <div className="space-y-2.5">
              {filteredFaqs.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.question}
                    className={`rounded-xl border bg-surface-canvas transition-[border-color,box-shadow] duration-300 ${
                      isOpen
                        ? "border-border-active-soft shadow-sm"
                        : "border-border-subtle hover:border-border-strong"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4"
                    >
                      <div className="flex items-baseline gap-3.5 min-w-0">
                        <span
                          className={`text-xs font-mono tabular-nums shrink-0 ${
                            isOpen ? "text-brand-blue font-medium" : "text-content-muted"
                          }`}
                        >
                          {item.index}
                        </span>
                        <span className="text-sm sm:text-[15px] font-medium text-content-primary">
                          {item.question}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden sm:inline text-xs font-mono text-content-muted">
                          {item.category}
                        </span>
                        <Plus
                          size={16}
                          strokeWidth={1.5}
                          aria-hidden="true"
                          className={`text-content-muted transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                            isOpen ? "rotate-45 text-brand-blue" : ""
                          }`}
                        />
                      </div>
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-4 sm:pl-[50px] text-sm text-content-secondary leading-relaxed">
                          {item.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Call to Action */}
        <section className="pt-16">
          <div className="relative overflow-hidden rounded-2xl border border-border-strong/60 bg-surface-canvas px-6 py-12 sm:px-12 sm:py-16 text-center shadow-sm">
            {/* Subtle architectural dot ground (zero colored glow) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(var(--border-strong) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />

            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.12] text-content-primary">
                Audit your resume against a real job description
              </h2>
              <p className="text-sm sm:text-base text-content-secondary max-w-xl mx-auto leading-relaxed">
                Upload a PDF or paste your resume to inspect evidence gaps and compile a tailored ATS PDF inside SkillTwin.
              </p>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="group w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-content-primary px-6 text-sm font-medium text-surface-canvas transition-[opacity,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:opacity-90 hover:-translate-y-px hover:shadow-[var(--shadow-btn-primary-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
                >
                  <span>Open SkillTwin Workspace</span>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.9}
                    aria-hidden="true"
                    className="transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection("how-it-works")}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-border-subtle bg-surface-canvas px-6 text-sm font-medium text-content-primary transition-[background-color,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:bg-surface-muted hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
                >
                  Review Workflow
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clarifying Structured Footer with Oversized Brand Fade */}
      <footer id="policies" className="border-t border-border-subtle bg-surface-canvas overflow-hidden" data-testid="landing-footer">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-14 sm:pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <SkillTwinLogo size="md" />
            <p className="text-sm text-content-secondary leading-relaxed max-w-sm">
              Compares resume claims against real code proof, unit tests, and GitHub repositories—with deterministic readiness scoring and single-page ATS LaTeX exports.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-content-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                Zero invented metrics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-blue" />
                Private by default
              </span>
            </div>
            <div className="pt-1">
              <a
                href="mailto:support@skilltwin.dev"
                className="inline-flex items-center px-3 py-1.5 rounded-full border border-border-subtle bg-surface-subtle text-xs font-mono text-content-secondary hover:text-content-primary hover:border-border-strong transition-colors duration-200"
              >
                support@skilltwin.dev
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-mono font-medium text-content-muted">Platform</h3>
            <ul className="space-y-2.5 text-sm text-content-secondary">
              <li>
                <button type="button" onClick={() => scrollToSection("how-it-works")} className="hover:text-content-primary transition-colors duration-200">
                  How it works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("capabilities")} className="hover:text-content-primary transition-colors duration-200">
                  Capabilities
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("verification-model")} className="hover:text-content-primary transition-colors duration-200">
                  Verification Model
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("faq")} className="hover:text-content-primary transition-colors duration-200">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-mono font-medium text-content-muted">Workspace</h3>
            <ul className="space-y-2.5 text-sm text-content-secondary">
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors duration-200">
                  Skill Matrix
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors duration-200">
                  Visual &amp; LaTeX Studio
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors duration-200">
                  GitHub Evidence
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterApp} className="hover:text-content-primary transition-colors duration-200">
                  Public Twin Dossier
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-mono font-medium text-content-muted">Legal &amp; Transparency</h3>
            <ul className="space-y-2.5 text-sm text-content-secondary">
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("privacy")}
                  className="hover:text-content-primary transition-colors duration-200"
                  data-testid="footer-privacy-link"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("terms")}
                  className="hover:text-content-primary transition-colors duration-200"
                  data-testid="footer-terms-link"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("cookies")}
                  className="hover:text-content-primary transition-colors duration-200"
                  data-testid="footer-cookies-link"
                >
                  Cookie &amp; Session Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy("ai_policy")}
                  className="hover:text-content-primary transition-colors duration-200"
                  data-testid="footer-ai-policy-link"
                >
                  AI &amp; Evidence Transparency
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border-subtle">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 text-xs text-content-muted">
            <span>© 2026 SkillTwin · Metrics traced strictly to source resumes and GitHub repositories</span>
            <div className="flex items-center justify-center gap-x-4 gap-y-2 flex-wrap">
              <button type="button" onClick={() => openPolicy("privacy")} className="hover:text-content-primary transition-colors duration-200">
                Privacy
              </button>
              <button type="button" onClick={() => openPolicy("terms")} className="hover:text-content-primary transition-colors duration-200">
                Terms
              </button>
              <button type="button" onClick={() => openPolicy("cookies")} className="hover:text-content-primary transition-colors duration-200">
                Cookies
              </button>
              <button type="button" onClick={() => openPolicy("ai_policy")} className="hover:text-content-primary transition-colors duration-200">
                AI Transparency
              </button>
              <span className="hidden sm:inline text-border-strong" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => scrollToSection("top")}
                className="font-mono text-content-secondary hover:text-content-primary transition-colors duration-200"
              >
                Top ↑
              </button>
            </div>
          </div>
        </div>

        <FooterWordmarkBand />
      </footer>
    </div>
  );
};
