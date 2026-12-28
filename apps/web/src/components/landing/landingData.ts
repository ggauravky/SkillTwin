import {
  FileCode2,
  GitBranch,
  MessageSquare,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface NavSectionLink {
  id: string;
  label: string;
}

export const LANDING_NAV_SECTIONS: NavSectionLink[] = [
  { id: "how-it-works", label: "How it works" },
  { id: "capabilities", label: "Capabilities" },
  { id: "verification-model", label: "Verification" },
  { id: "faq", label: "FAQ" },
];

export interface VerificationRow {
  skill: string;
  status: string;
  variant: "match" | "partial" | "gap";
  confidence: number;
  evidence: string;
  barColor: string;
}

export interface HeroRolePreview {
  id: string;
  label: string;
  targetTitle: string;
  fitScore: number;
  rows: VerificationRow[];
  diffBefore: string;
  diffAfter: string;
}

export const HERO_ROLE_PREVIEWS: HeroRolePreview[] = [
  {
    id: "fullstack",
    label: "Full Stack",
    targetTitle: "Senior Full Stack Engineer",
    fitScore: 78,
    rows: [
      {
        skill: "React & TypeScript",
        status: "Verified",
        variant: "match",
        confidence: 92,
        evidence: "2 production repos · component & hook architecture",
        barColor: "bg-status-success",
      },
      {
        skill: "PostgreSQL",
        status: "Verified",
        variant: "match",
        confidence: 86,
        evidence: "Indexed schemas & query optimization in API repo",
        barColor: "bg-status-success",
      },
      {
        skill: "Docker",
        status: "Partial",
        variant: "partial",
        confidence: 48,
        evidence: "Listed in skills; no Dockerfile or compose manifest",
        barColor: "bg-status-warning",
      },
      {
        skill: "Automated Testing",
        status: "Critical Gap",
        variant: "gap",
        confidence: 0,
        evidence: "Required by JD; no unit or integration suites found",
        barColor: "bg-status-error",
      },
    ],
    diffBefore: "Built backend APIs and worked on PostgreSQL database performance.",
    diffAfter:
      "Engineered Express REST APIs with indexed PostgreSQL queries and Zod schema validation.",
  },
  {
    id: "backend",
    label: "Backend API",
    targetTitle: "Staff Backend Engineer",
    fitScore: 84,
    rows: [
      {
        skill: "Node.js & Express",
        status: "Verified",
        variant: "match",
        confidence: 94,
        evidence: "Typed REST routers, middleware chains & rate limiting",
        barColor: "bg-status-success",
      },
      {
        skill: "Redis Caching",
        status: "Verified",
        variant: "match",
        confidence: 81,
        evidence: "TTL cache layer with prefix invalidation in API",
        barColor: "bg-status-success",
      },
      {
        skill: "Kubernetes",
        status: "Partial",
        variant: "partial",
        confidence: 42,
        evidence: "Mentioned in resume summary; no Helm/YAML manifests",
        barColor: "bg-status-warning",
      },
      {
        skill: "Observability",
        status: "Critical Gap",
        variant: "gap",
        confidence: 18,
        evidence: "Required tracing metrics missing from repo evidence",
        barColor: "bg-status-error",
      },
    ],
    diffBefore: "Added Redis to make the backend API faster.",
    diffAfter:
      "Added Redis TTL caching with prefix invalidation for workspace & public profile reads.",
  },
];

export const PIPELINE_STEPS = [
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

export const SUPPORTED_SIGNALS = [
  "TypeScript",
  "React",
  "Node.js",
  "PostgreSQL",
  "Docker",
  "Python",
  "Redis",
  "GitHub REST API",
  "LaTeX / ATS PDF",
  "Zod Contracts",
  "MongoDB",
  "Vitest / Jest",
];

export interface CapabilitySpec {
  id: "latex" | "github" | "simulator" | "public-twin";
  tag: string;
  title: string;
  description: string;
  icon: LucideIcon;
  highlights: string[];
}

export const WORKSPACE_CAPABILITIES: CapabilitySpec[] = [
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
      "Verify claimed resume technologies against real repository languages, commit signals, and project metadata via the GitHub REST API without scraping.",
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

export interface GapExampleItem {
  id: string;
  skill: string;
  category: "match" | "partial" | "gap";
  badge: string;
  variant: "match" | "partial" | "gap";
  description: string;
  evidenceSource: string;
}

export const GAP_ENGINE_EXAMPLES: GapExampleItem[] = [
  {
    id: "react",
    skill: "React.js",
    category: "match",
    badge: "Match · Strong",
    variant: "match",
    description: "Listed in resume and corroborated across two production projects.",
    evidenceSource: "Resume + 2 repositories",
  },
  {
    id: "docker",
    skill: "Docker",
    category: "partial",
    badge: "Weak Evidence",
    variant: "partial",
    description: "Claimed in skills list, but containerfiles or orchestration are not demonstrated.",
    evidenceSource: "Skills section only",
  },
  {
    id: "testing",
    skill: "Automated Testing",
    category: "gap",
    badge: "Critical Gap",
    variant: "gap",
    description: "Required for target role; unit or integration test suites are missing from evidence.",
    evidenceSource: "No supporting artifact",
  },
];

export const LANDING_FAQS = [
  {
    id: "ai-vs-deterministic",
    question: "How much of SkillTwin is deterministic versus AI-generated?",
    answer:
      "Skill alias normalization, 5-tier gap classification, priority scoring, readiness weights, and recruiter JD matching all run through deterministic TypeScript engines. Language models only assist with unstructured extraction and phrasing when configured, with deterministic fallbacks always available.",
  },
  {
    id: "github-auth",
    question: "Do I have to grant write access to my GitHub account?",
    answer:
      "No. Sign-in authentication (handled by Clerk) is completely separate from GitHub repository analysis. You choose which public username to inspect, and any optional personal access token you enter is held in memory only and never written to browser storage.",
  },
  {
    id: "no-fabrication",
    question: "Will the Resume Optimizer invent metrics or skills I do not have?",
    answer:
      "No. Bullet suggestions are strictly grounded in your existing resume statements and project context. Missing requirements are flagged as gaps or weak evidence rather than silently injected into your resume.",
  },
  {
    id: "latex-pdf",
    question: "How does LaTeX Resume Studio compile PDFs without local setup?",
    answer:
      "SkillTwin pre-sanitizes generated TeX source to prevent empty environments and common spacing errors, then compiles via local tectonic/pdflatex when available or through the open-source latexonline.cc service as a fallback.",
  },
  {
    id: "public-privacy",
    question: "Can I keep my Verified Twin Dossier private?",
    answer:
      "Yes. From Profile settings you control public visibility, recruiter JD matching, GitHub evidence display, skill matrix visibility, project cards, and contact email exposure independently using instant toggles.",
  },
];
