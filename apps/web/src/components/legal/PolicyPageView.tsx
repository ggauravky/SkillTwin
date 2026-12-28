import React from "react";
import { ArrowLeft, Terminal, ShieldCheck, FileText, Cookie, Cpu } from "lucide-react";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { Button } from "../common/Button.js";

export type PolicyType = "privacy" | "terms" | "cookies" | "ai_policy";

interface PolicyPageViewProps {
  policy: PolicyType;
  onNavigate: (screen: string) => void;
  onEnterApp: () => void;
}

interface PolicySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface PolicySpec {
  title: string;
  subtitle: string;
  updatedAt: string;
  icon: React.ReactNode;
  sections: PolicySection[];
}

const POLICY_CONTENT: Record<PolicyType, PolicySpec> = {
  privacy: {
    title: "Privacy Policy",
    subtitle: "How SkillTwin handles your account details, resumes, job descriptions, and repository signals.",
    updatedAt: "December 2026",
    icon: <ShieldCheck size={18} strokeWidth={1.5} className="text-brand-blue" />,
    sections: [
      {
        heading: "1. Information we collect",
        paragraphs: [
          "When you create an account or sign in through Clerk, SkillTwin receives your basic identity details (name, verified email address, avatar URL, and Clerk user ID) so we can link and isolate your developer workspace.",
          "Inside the workspace, we store the resumes (PDF or text), target job descriptions, extracted skill matrices, gap reports, optimization drafts, and public dossier settings that you choose to upload or generate.",
        ],
      },
      {
        heading: "2. GitHub repository evidence",
        paragraphs: [
          "GitHub repository analysis is strictly separated from authentication. When you run an evidence scan, SkillTwin queries public repository metadata via the GitHub REST API for the username you enter.",
          "If you supply an optional personal access token to inspect private repositories, that token is used only during the requested scan and is never returned in API responses or public twin dossiers.",
        ],
      },
      {
        heading: "3. Public Verified Twin visibility",
        paragraphs: [
          "Your Public Verified Twin dossier is controlled by explicit switches in your Developer Profile settings. You choose whether your profile is discoverable, whether to show your skill matrix, projects, or GitHub citations, and whether your contact email appears.",
        ],
      },
      {
        heading: "4. Storage, sharing, and deletion",
        paragraphs: [
          "SkillTwin does not sell your personal information or resume content to third parties. Authentication is managed by Clerk, application data is stored in MongoDB, and optional AI extraction calls are sent only when Gemini processing is enabled.",
          "To request account or data deletion, delete your account in Clerk or contact support@skilltwin.dev.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    subtitle: "Rules and responsibilities for using the SkillTwin developer career workspace.",
    updatedAt: "December 2026",
    icon: <FileText size={18} strokeWidth={1.5} className="text-brand-blue" />,
    sections: [
      {
        heading: "1. Scope of service",
        paragraphs: [
          "SkillTwin provides tools to parse resumes, normalize technical skills, compare qualifications against job descriptions, generate ATS-compatible LaTeX resumes, practice technical interviews, and publish an evidence-backed developer dossier.",
        ],
      },
      {
        heading: "2. Your content and ownership",
        paragraphs: [
          "You retain full ownership of the resumes, bullet points, project descriptions, LaTeX source files, and profile information you submit to SkillTwin.",
          "You are responsible for verifying the accuracy of any resume, cover letter, or public profile generated from SkillTwin before sharing it with employers or recruiters.",
        ],
      },
      {
        heading: "3. Acceptable use",
        paragraphs: [
          "You agree not to misuse the platform, attempt unauthorized access to other users' workspaces, abuse API rate limits, or upload malicious files or false third-party impersonations.",
        ],
      },
      {
        heading: "4. Availability and warranties",
        paragraphs: [
          "SkillTwin is provided on an as-available basis. While we include local and cloud compilation fallbacks for LaTeX PDF export and deterministic engines for gap analysis, uninterrupted uptime of third-party compilers, OAuth providers, or external AI APIs cannot be guaranteed.",
          "Questions regarding these terms can be sent to support@skilltwin.dev.",
        ],
      },
    ],
  },
  cookies: {
    title: "Cookie & Session Policy",
    subtitle: "Essential cookies and browser storage used for authentication and theme preferences.",
    updatedAt: "December 2026",
    icon: <Cookie size={18} strokeWidth={1.5} className="text-brand-blue" />,
    sections: [
      {
        heading: "1. Essential authentication cookies",
        paragraphs: [
          "SkillTwin uses Clerk to manage sign-in, multi-factor verification, and active sessions. Clerk sets strictly necessary session cookies and short-lived JSON Web Tokens so authenticated API requests can be verified securely.",
        ],
      },
      {
        heading: "2. Preference storage",
        paragraphs: [
          "We store your light or dark appearance selection in browser local storage under the key skilltwin_theme so your chosen mode loads without flicker on future visits.",
        ],
      },
      {
        heading: "3. No advertising trackers",
        paragraphs: [
          "SkillTwin does not place third-party advertising cookies or cross-site behavioral tracking pixels.",
        ],
      },
    ],
  },
  ai_policy: {
    title: "AI & Evidence Transparency",
    subtitle: "How SkillTwin separates deterministic verification from language-model assistance.",
    updatedAt: "December 2026",
    icon: <Cpu size={18} strokeWidth={1.5} className="text-brand-blue" />,
    sections: [
      {
        heading: "1. Evidence-grounded design",
        paragraphs: [
          "SkillTwin never treats an AI estimate as objective proof of engineering proficiency. Every skill score and gap tier maps back to concrete signals from your resume experience, projects, or corroborated repository evidence.",
        ],
      },
      {
        heading: "2. Zero-hallucination resume rewriting",
        paragraphs: [
          "Resume optimization suggestions revise phrasing and clarity strictly around technologies and responsibilities present in your existing evidence. The optimizer never fabricates percentages, metrics, or tools you have not demonstrated.",
        ],
      },
      {
        heading: "3. Deterministic vs. AI-assisted stages",
        paragraphs: [
          "Skill normalization, 5-tier gap classification (Strong Match, Partial Match, Weak Evidence, Critical Gap, Optional), readiness weighting, and recruiter JD matching run through deterministic TypeScript engines.",
          "When a Gemini API key is configured, language models assist with unstructured resume/JD entity extraction and interview question feedback; deterministic fallbacks remain active whenever external AI credentials are unavailable.",
        ],
      },
    ],
  },
};

const POLICY_TABS: Array<{ id: PolicyType; label: string }> = [
  { id: "privacy", label: "Privacy Policy" },
  { id: "terms", label: "Terms of Service" },
  { id: "cookies", label: "Cookie Policy" },
  { id: "ai_policy", label: "AI & Evidence Policy" },
];

export const PolicyPageView: React.FC<PolicyPageViewProps> = ({
  policy,
  onNavigate,
  onEnterApp,
}) => {
  const spec = POLICY_CONTENT[policy];

  return (
    <div className="min-h-screen bg-surface-subtle text-content-primary flex flex-col" data-testid={`policy-page-${policy}`}>
      {/* Header */}
      <header className="border-b border-border-subtle bg-surface-canvas sticky top-0 z-30">
        <div className="max-w-5xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("landing")}
              className="flex items-center gap-2.5 text-content-primary hover:opacity-80 transition-opacity"
            >
              <div className="w-7 h-7 rounded-sm bg-brand-blue flex items-center justify-center text-white shrink-0">
                <Terminal size={15} strokeWidth={1.5} />
              </div>
              <span className="text-base font-semibold tracking-tight">
                Skill<span className="text-brand-blue">Twin</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("landing")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-content-secondary hover:text-content-primary transition-colors"
              data-testid="policy-back-home-btn"
            >
              <ArrowLeft size={15} strokeWidth={1.5} />
              <span>Back to Home</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button variant="primary" size="sm" onClick={onEnterApp}>
              Open Workspace
            </Button>
          </div>
        </div>
      </header>

      {/* Main Legal Document */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        {/* Policy Switcher Tabs */}
        <nav className="flex flex-wrap gap-2" aria-label="Policy documents">
          {POLICY_TABS.map((tab) => {
            const active = tab.id === policy;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-medium border transition-colors ${
                  active
                    ? "bg-brand-light text-brand-dark border-border-active"
                    : "bg-surface-canvas text-content-secondary border-border-subtle hover:bg-surface-muted hover:text-content-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <article className="bg-surface-canvas border border-border-subtle rounded-lg p-6 sm:p-10 shadow-sm space-y-8">
          <header className="pb-6 border-b border-border-subtle space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-mono text-content-muted">
              {spec.icon}
              <span>Last updated · {spec.updatedAt}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-content-primary">
              {spec.title}
            </h1>
            <p className="text-base sm:text-lg text-content-secondary leading-relaxed">
              {spec.subtitle}
            </p>
          </header>

          <div className="space-y-8">
            {spec.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="text-lg sm:text-xl font-semibold text-content-primary">
                  {section.heading}
                </h2>
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className="text-sm sm:text-base text-content-secondary leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </main>

      <footer className="border-t border-border-subtle bg-surface-canvas py-6 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-content-muted">
          <span>© 2026 SkillTwin · Evidence-based developer career intelligence</span>
          <a href="mailto:support@skilltwin.dev" className="hover:text-content-primary transition-colors">
            support@skilltwin.dev
          </a>
        </div>
      </footer>
    </div>
  );
};
