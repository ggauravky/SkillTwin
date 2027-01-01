import React, { useState, useEffect, useCallback } from "react";
import {
  Check,
  X,
  Link2,
  Pencil,
  ShieldCheck,
  Mail,
  GitBranch,
  Globe,
  BarChart2,
  Target,
  Zap,
  ExternalLink,
  Loader2,
  Share2,
  Star,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  FolderGit2,
} from "lucide-react";
import type { PublicTwinProfile, RecruiterMatchResponse } from "@skilltwin/contracts";
import { getPublicTwinProfile, matchRecruiterJobDescription } from "../../api/client.js";
import { loadPublicTwinCache, savePublicTwinCache } from "../../lib/workspaceCache.js";
import { Button } from "../common/Button.js";
import { Badge } from "../common/Badge.js";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";
import { FooterWordmarkBand } from "../common/FooterWordmarkBand.js";
import { SiteNavbar } from "../layout/SiteNavbar.js";

interface PublicTwinViewProps {
  username: string;
  onNavigate: (screen: any) => void;
  isOwner?: boolean;
}

const INITIAL_VISIBLE_SKILLS = 6;

const SAMPLE_JD_PRESETS = [
  {
    title: "Senior Full Stack Engineer",
    text: `Job Title: Senior Full Stack Engineer\nCompany: High-Growth Tech Scaleup\n\nRequirements:\n- 4+ years of professional experience with TypeScript and React.\n- Strong proficiency in Node.js backends and RESTful API architecture.\n- Hands-on experience with PostgreSQL database modeling and query optimization.\n- Experience with Docker containerization and modern CI/CD pipelines.\n- Passion for clean, test-driven architecture and code reviews.`,
  },
  {
    title: "Backend Distributed Systems Engineer",
    text: `Job Title: Backend Systems Engineer\nRequirements:\n- Deep expertise in Node.js, Express/NestJS, or Go for high-throughput services.\n- Experience designing resilient PostgreSQL and Redis caching architectures.\n- Strong background in microservices, asynchronous message queues, and API security (OAuth/JWT).\n- Demonstrated experience with automated unit and integration testing.`,
  },
  {
    title: "Frontend Architect / React Specialist",
    text: `Job Title: Staff Frontend Engineer\nRequirements:\n- Mastery of TypeScript, React 18+, modern state management, and Vite build tooling.\n- Proven track record building responsive, accessible, high-performance web applications.\n- Strong design system acumen with modular CSS and component architectures.\n- Experience profiling web vitals and reducing bundle sizes.`,
  },
];

export const PublicTwinView: React.FC<PublicTwinViewProps> = ({
  username,
  onNavigate,
  isOwner = false,
}) => {
  const [profile, setProfile] = useState<PublicTwinProfile | null>(() => loadPublicTwinCache(username));
  const [loading, setLoading] = useState(() => !loadPublicTwinCache(username));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Skills filter & compact collapse toggle ("View All Skills")
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [highlightedSkillQuery, setHighlightedSkillQuery] = useState<string>("");

  // Recruiter JD matcher tool state
  const [jdText, setJdText] = useState("");
  const [selectedRoleTitle, setSelectedRoleTitle] = useState("");
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchResult, setMatchResult] = useState<RecruiterMatchResponse | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchProfile = useCallback(
    async (background: boolean) => {
      if (background) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await getPublicTwinProfile(username);
        setProfile(data);
        savePublicTwinCache(data);
      } catch (err: any) {
        if (!background) {
          setError(err?.message || "Failed to load public profile.");
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [username]
  );

  useEffect(() => {
    let active = true;
    const cached = loadPublicTwinCache(username);
    if (cached && active) {
      setProfile(cached);
      setLoading(false);
      void fetchProfile(true);
    } else if (active) {
      setProfile(null);
      setLoading(true);
      void fetchProfile(false);
    }
    return () => {
      active = false;
    };
  }, [username, fetchProfile]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText?.(window.location.href);
      showToast("Public Dossier link copied to clipboard");
    }
  };

  const handleShareLinkedIn = () => {
    if (typeof window !== "undefined") {
      const shareUrl = encodeURIComponent(window.location.href);
      const title = encodeURIComponent(
        `${profile?.name || "Developer"}'s Verified Digital Twin Dossier on SkillTwin`
      );
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}&title=${title}`,
        "_blank"
      );
    }
  };

  const handleRunMatch = async () => {
    if (!jdText.trim() || jdText.trim().length < 10) {
      setMatchError("Please enter at least 10 characters of a job description.");
      return;
    }

    setMatchingLoading(true);
    setMatchError(null);

    try {
      const result = await matchRecruiterJobDescription(
        username,
        jdText.trim(),
        selectedRoleTitle || undefined
      );
      setMatchResult(result);
    } catch (err: any) {
      setMatchError(err?.message || "Failed to execute JD matching analysis.");
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleApplyPreset = (preset: { title: string; text: string }) => {
    setSelectedRoleTitle(preset.title);
    setJdText(preset.text);
    setMatchResult(null);
    setMatchError(null);
  };

  const handleSelectProjectLanguage = (language: string) => {
    const clean = language.trim().toLowerCase();
    setSelectedCategory("all");
    setShowAllSkills(true);
    setHighlightedSkillQuery((prev) => (prev === clean ? "" : clean));
    if (typeof document !== "undefined") {
      document.getElementById("verified-skills-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-subtle flex flex-col items-center justify-center px-6 text-center">
        <div className="w-10 h-10 rounded-md bg-surface-canvas border border-border-subtle flex items-center justify-center text-brand-blue mb-4 shadow-subtle">
          <Loader2 size={20} strokeWidth={1.5} className="animate-spin" />
        </div>
        <h2 className="text-lg font-medium text-content-primary mb-1">
          Loading Verified Digital Twin...
        </h2>
        <p className="text-sm text-content-secondary">
          Retrieving verified repository evidence and skill proof points for @{username}
        </p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-surface-subtle flex flex-col items-center justify-center px-6 text-center">
        <div className="w-12 h-12 rounded-lg bg-red-500/10 border border-red-500/25 flex items-center justify-center text-status-error mb-4">
          <X size={22} strokeWidth={1.5} />
        </div>
        <h2 className="text-xl font-medium text-content-primary mb-2">Dossier Not Available</h2>
        <p className="text-sm text-content-secondary max-w-md leading-relaxed mb-6">
          The requested profile <strong className="text-content-primary">@{username}</strong> was not
          found or has been set to private by the developer.
        </p>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="md" onClick={() => onNavigate("landing")}>
            SkillTwin Home
          </Button>
          <Button variant="primary" size="md" onClick={() => onNavigate("signup")}>
            Create Your Own Twin
          </Button>
        </div>
      </div>
    );
  }

  // Filter skills by selected category & optional project language highlight
  const filteredSkills = profile.skills.filter((s) => {
    const matchesCategory =
      selectedCategory === "all" ||
      s.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesLang =
      !highlightedSkillQuery ||
      s.name.toLowerCase().includes(highlightedSkillQuery) ||
      highlightedSkillQuery.includes(s.name.toLowerCase());
    return matchesCategory && matchesLang;
  });

  const hasHiddenSkills = filteredSkills.length > INITIAL_VISIBLE_SKILLS;
  const visibleSkills =
    showAllSkills || !hasHiddenSkills
      ? filteredSkills
      : filteredSkills.slice(0, INITIAL_VISIBLE_SKILLS);

  const categories = [
    { id: "all", label: "All Skills" },
    { id: "frontend", label: "Frontend" },
    { id: "backend", label: "Backend" },
    { id: "devops", label: "DevOps & Cloud" },
    { id: "core", label: "Core Tech" },
  ];

  const initials = (profile.name || "DT")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const repoCount = profile.verifiedBadges.totalRepositoriesAnalyzed || 0;
  const locCount = profile.verifiedBadges.totalLinesOfCode || 0;
  const readinessScore = profile.stats.readinessScore;

  return (
    <div className="min-h-screen bg-surface-subtle text-content-primary flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-content-primary text-surface-canvas px-4 py-3 rounded-md shadow-popover text-xs font-medium flex items-center gap-2">
          <Check size={14} strokeWidth={1.75} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Shared Floating Navbar */}
      <SiteNavbar
        onLogoClick={() => onNavigate("landing")}
        logoSize="sm"
        leftSlot={
          <Badge variant="match" className="hidden sm:inline-flex">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success inline-block" />
            <span>Verified Dossier</span>
          </Badge>
        }
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchProfile(true)}
              disabled={isRefreshing}
              title="Refresh dossier data"
              aria-label="Refresh dossier data"
              data-testid="refresh-twin-btn"
              className="h-8 w-8 rounded-full border border-border-subtle bg-surface-canvas hover:bg-surface-muted inline-flex items-center justify-center text-content-secondary hover:text-content-primary transition-colors disabled:opacity-50"
            >
              <RefreshCw size={13} strokeWidth={1.5} className={isRefreshing ? "animate-spin" : ""} />
            </button>

            <Button
              variant="outline"
              size="sm"
              icon={<Link2 size={14} strokeWidth={1.5} />}
              onClick={handleCopyLink}
              className="!rounded-full"
            >
              <span className="hidden sm:inline">Copy URL</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={<Share2 size={14} strokeWidth={1.5} />}
              onClick={handleShareLinkedIn}
              className="hidden md:inline-flex !rounded-full"
            >
              Share Dossier
            </Button>

            {isOwner ? (
              <Button
                variant="primary"
                size="sm"
                icon={<Pencil size={14} strokeWidth={1.5} />}
                onClick={() => onNavigate("profile")}
                className="!rounded-full"
              >
                Edit Settings
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                icon={<Zap size={14} strokeWidth={1.5} />}
                onClick={() => onNavigate("signup")}
                className="!rounded-full"
              >
                Claim Your Twin
              </Button>
            )}
          </div>
        }
      />

      {/* Main Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-8">
        {/* 1. Candidate Identity Hero & Authentic Telemetry */}
        <section className="bg-surface-canvas border border-border-subtle rounded-lg p-6 sm:p-8 shadow-subtle">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            {/* Avatar & Core Identity */}
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="relative shrink-0">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="w-20 h-20 rounded-lg border border-border-subtle object-cover bg-surface-muted"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-lg border border-border-subtle bg-brand-light text-brand-dark flex items-center justify-center text-xl font-medium">
                    {initials}
                  </div>
                )}
                <div
                  title={
                    profile.verifiedBadges.emailVerified
                      ? "Email Verified Engineer"
                      : "SkillTwin Engineer Profile"
                  }
                  className="absolute -bottom-1 -right-1 w-6 h-6 rounded-sm bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-status-success bg-surface-canvas"
                >
                  <Check size={13} strokeWidth={2} />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-content-primary">
                    {profile.name}
                  </h1>
                  <span className="text-sm font-mono text-content-muted">@{profile.username}</span>
                  <Badge variant="neutral">{profile.targetRole}</Badge>
                </div>

                <p className="mt-2 text-base font-medium text-content-primary leading-snug">
                  {profile.headline}
                </p>

                {profile.bio && (
                  <p className="mt-2 text-sm text-content-secondary max-w-2xl leading-relaxed">
                    {profile.bio}
                  </p>
                )}

                {profile.customPitch && (
                  <div className="mt-4 px-4 py-3 bg-surface-subtle border-l-2 border-brand-blue rounded-r-md text-sm text-content-secondary leading-relaxed">
                    <strong className="text-content-primary font-medium">Developer Pitch:</strong>{" "}
                    {profile.customPitch}
                  </div>
                )}
              </div>
            </div>

            {/* Social & Contact Actions */}
            <div className="flex flex-col gap-2 min-w-[200px] shrink-0">
              {profile.socials.contactEmail && (
                <a
                  href={`mailto:${profile.socials.contactEmail}?subject=${encodeURIComponent(
                    `Interview Opportunity via SkillTwin: ${profile.targetRole}`
                  )}`}
                  className="btn btn-primary w-full justify-center no-underline"
                >
                  <Mail size={15} strokeWidth={1.5} />
                  <span>Contact Candidate</span>
                </a>
              )}

              <div className="flex gap-2 flex-wrap">
                {profile.socials.github && (
                  <a
                    href={profile.socials.github}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm flex-1 justify-center no-underline"
                  >
                    <GitBranch size={14} strokeWidth={1.5} />
                    <span>GitHub</span>
                  </a>
                )}
                {profile.socials.linkedin && (
                  <a
                    href={profile.socials.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm flex-1 justify-center no-underline"
                  >
                    <ExternalLink size={14} strokeWidth={1.5} />
                    <span>LinkedIn</span>
                  </a>
                )}
                {profile.socials.portfolio && (
                  <a
                    href={profile.socials.portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm flex-1 justify-center no-underline"
                  >
                    <Globe size={14} strokeWidth={1.5} />
                    <span>Live Portfolio</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Authentic Telemetry Strip (Zero hardcoded figures) */}
          <div className="mt-6 pt-6 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-surface-subtle border border-border-subtle rounded-md p-4 flex items-center gap-3">
              <ShieldCheck
                size={18}
                strokeWidth={1.5}
                className={
                  profile.verifiedBadges.emailVerified
                    ? "text-status-success shrink-0"
                    : "text-content-muted shrink-0"
                }
              />
              <div>
                <div className="text-xs text-content-muted">Candidate Identity</div>
                <div
                  className={`text-sm font-medium mt-0.5 ${
                    profile.verifiedBadges.emailVerified
                      ? "text-status-success"
                      : "text-content-primary"
                  }`}
                >
                  {profile.verifiedBadges.emailVerified
                    ? "Email & Domain Verified"
                    : "Pending Verification"}
                </div>
              </div>
            </div>

            <div className="bg-surface-subtle border border-border-subtle rounded-md p-4 flex items-center gap-3">
              <GitBranch size={18} strokeWidth={1.5} className="text-content-secondary shrink-0" />
              <div>
                <div className="text-xs text-content-muted">Codebase Signals</div>
                <div className="text-sm font-medium text-content-primary tabular-nums mt-0.5">
                  {repoCount > 0 ? `${repoCount} Repositories Verified` : "No Repos Linked"}
                </div>
              </div>
            </div>

            <div className="bg-surface-subtle border border-border-subtle rounded-md p-4 flex items-center gap-3">
              <BarChart2 size={18} strokeWidth={1.5} className="text-content-secondary shrink-0" />
              <div>
                <div className="text-xs text-content-muted">Code Volume Analyzed</div>
                <div className="text-sm font-medium text-content-primary tabular-nums mt-0.5">
                  {locCount > 0 ? `${locCount.toLocaleString()} LOC` : "Pending Analysis"}
                </div>
              </div>
            </div>

            <div className="bg-surface-subtle border border-border-subtle rounded-md p-4 flex items-center gap-3">
              <Zap size={18} strokeWidth={1.5} className="text-brand-blue shrink-0" />
              <div>
                <div className="text-xs text-content-muted">Verification Benchmark</div>
                <div className="text-sm font-medium text-content-primary tabular-nums mt-0.5">
                  {typeof readinessScore === "number"
                    ? `${readinessScore}% Evidence Readiness`
                    : `${profile.skills.length} Skills Indexed`}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. UPPER SECTION: Featured Repositories & Starred Projects */}
        <section className="space-y-4" data-testid="featured-projects-section">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-medium tracking-tight text-content-primary flex items-center gap-2">
                <FolderGit2 size={18} strokeWidth={1.5} className="text-brand-blue shrink-0" />
                <span>Featured Repositories &amp; Starred Projects</span>
              </h2>
              <p className="text-sm text-content-secondary mt-1">
                Live deployed builds and primary codebase proof inspected from GitHub repositories. Select any tag to inspect matching verified skills below.
              </p>
            </div>
            {profile.socials.github && (
              <a
                href={profile.socials.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-blue hover:underline shrink-0"
              >
                <span>View GitHub Profile</span>
                <ExternalLink size={12} strokeWidth={1.5} />
              </a>
            )}
          </div>

          {profile.featuredProjects.length === 0 ? (
            <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 text-sm text-content-secondary">
              No public repositories or resume projects have been linked to this dossier yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.featuredProjects.map((project, idx) => (
                <div
                  key={idx}
                  className="bg-surface-canvas border border-border-subtle rounded-lg p-6 shadow-subtle flex flex-col justify-between gap-4 hover:border-border-strong transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-base font-medium text-content-primary">
                        {project.name}
                      </h3>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                        {typeof project.stars === "number" && project.stars > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-content-secondary bg-surface-subtle border border-border-subtle px-2 py-0.5 rounded">
                            <Star size={11} strokeWidth={1.5} className="text-amber-500" />
                            <span>{project.stars}</span>
                          </span>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium bg-brand-light text-brand-blue border border-border-active-soft px-2 py-0.5 rounded hover:bg-brand-blue hover:text-white transition-colors"
                          >
                            <Globe size={11} strokeWidth={1.5} />
                            <span>Live Site</span>
                            <ExternalLink size={11} strokeWidth={1.5} />
                          </a>
                        )}
                        {project.repoUrl && (
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                          >
                            <span>GitHub</span>
                            <ExternalLink size={12} strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-content-secondary leading-relaxed mb-4">
                      {project.description}
                    </p>

                    {/* Clickable Languages / Skills Tags */}
                    {project.languages.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {project.languages.map((lang, lIdx) => (
                          <button
                            key={lIdx}
                            type="button"
                            onClick={() => handleSelectProjectLanguage(lang)}
                            title={`Filter verified skills matching ${lang}`}
                            className="px-2.5 py-0.5 rounded-sm text-xs font-medium bg-surface-muted text-content-primary border border-border-subtle hover:border-brand-blue/50 hover:text-brand-blue transition-colors"
                          >
                            {lang}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Architecture Highlights */}
                    {project.architectureHighlights && project.architectureHighlights.length > 0 && (
                      <div className="grid gap-1.5">
                        {project.architectureHighlights.map((arch, aIdx) => (
                          <div
                            key={aIdx}
                            className="text-xs text-content-secondary flex items-center gap-2"
                          >
                            <Check size={13} strokeWidth={2} className="text-status-success shrink-0" />
                            <span>{arch}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {project.verifiedMetrics &&
                    (typeof project.verifiedMetrics.commits === "number" ||
                      typeof project.verifiedMetrics.loc === "number") && (
                      <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs font-mono tabular-nums text-content-muted">
                        <span>
                          {typeof project.verifiedMetrics.commits === "number"
                            ? `${project.verifiedMetrics.commits.toLocaleString()} Commits`
                            : "Live GitHub Repo"}
                        </span>
                        {typeof project.verifiedMetrics.loc === "number" && (
                          <span>~{project.verifiedMetrics.loc.toLocaleString()} LOC</span>
                        )}
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Verified Skill Competencies (Collapsible — expands via "View All Skills") */}
        <section id="verified-skills-section" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-medium tracking-tight text-content-primary">
                Verified Skill Competencies
              </h2>
              <p className="text-sm text-content-secondary mt-1">
                Cross-referenced across repositories, unit tests, and resume experience.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex gap-2 flex-wrap items-center">
              {highlightedSkillQuery && (
                <button
                  type="button"
                  onClick={() => setHighlightedSkillQuery("")}
                  className="px-2.5 py-1.5 rounded-md text-xs font-mono bg-brand-light text-brand-blue border border-border-active-soft inline-flex items-center gap-1"
                >
                  <span>Filter: {highlightedSkillQuery}</span>
                  <X size={12} />
                </button>
              )}
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(c.id);
                    setHighlightedSkillQuery("");
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs border transition-colors ${
                    selectedCategory === c.id
                      ? "bg-brand-light border-border-active-soft text-brand-blue font-medium"
                      : "bg-surface-canvas border-border-subtle text-content-secondary hover:text-content-primary hover:bg-surface-muted font-medium"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {visibleSkills.length === 0 ? (
            <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 text-sm text-content-secondary">
              No verified skills match this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="public-skills-grid">
              {visibleSkills.map((skill, idx) => (
                <div
                  key={`${skill.name}-${idx}`}
                  className="bg-surface-canvas border border-border-subtle rounded-lg p-5 shadow-subtle hover:border-border-strong transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <h3 className="text-base font-medium text-content-primary">
                      {skill.name}
                    </h3>
                    <Badge variant={skill.level === "advanced" || skill.level === "expert" ? "match" : "neutral"}>
                      <span className="capitalize">{skill.level}</span>
                    </Badge>
                  </div>

                  {skill.verifiedByGithub && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-status-success font-medium mb-2">
                      <Check size={13} strokeWidth={2} />
                      <span>Verified in GitHub Code</span>
                    </div>
                  )}

                  {skill.evidenceSnippet && (
                    <p className="text-xs text-content-secondary leading-relaxed">
                      {skill.evidenceSnippet}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {hasHiddenSkills && (
            <div className="pt-1 flex justify-center">
              <Button
                variant="outline"
                size="md"
                icon={showAllSkills ? <ChevronUp size={15} strokeWidth={1.5} /> : <ChevronDown size={15} strokeWidth={1.5} />}
                onClick={() => setShowAllSkills((prev) => !prev)}
                data-testid="view-all-skills-btn"
              >
                {showAllSkills
                  ? "Show Fewer Skills"
                  : `View All Skills (${filteredSkills.length})`}
              </Button>
            </div>
          )}
        </section>

        {/* 4. Interactive Recruiter Evaluation */}
        <section className="bg-surface-canvas border border-border-subtle rounded-lg p-6 sm:p-8 shadow-subtle">
          <div className="mb-5">
            <div className="text-xs font-medium text-brand-blue mb-1">
              Recruiter Evaluation
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-content-primary flex items-center gap-2.5">
              <Target size={20} strokeWidth={1.5} className="text-brand-blue shrink-0" />
              <span>Compare Candidate Evidence Against a Role Description</span>
            </h2>
            <p className="text-sm text-content-secondary mt-1.5 leading-relaxed max-w-3xl">
              Paste a job description or pick a role template below. SkillTwin compares your requirements against {profile.name}&apos;s repository evidence and verified skill matrix.
            </p>
          </div>

          {/* Preset Buttons */}
          <div className="flex items-center gap-2 flex-wrap mb-4">
            <span className="text-xs font-medium text-content-muted mr-1">
              Role Templates:
            </span>
            {SAMPLE_JD_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`px-3 py-1.5 rounded-md text-xs border transition-colors ${
                  selectedRoleTitle === preset.title
                    ? "bg-brand-light border-border-active-soft text-brand-blue font-medium"
                    : "bg-surface-subtle border-border-subtle text-content-secondary hover:text-content-primary hover:bg-surface-muted font-medium"
                }`}
              >
                {preset.title}
              </button>
            ))}
          </div>

          {/* JD Input Area */}
          <div className="mb-4">
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste your job description requirements, responsibilities, or tech stack here..."
              rows={5}
              className="w-full bg-surface-subtle border border-border-subtle rounded-md p-4 text-sm text-content-primary leading-relaxed resize-y focus:bg-surface-canvas"
            />
            {matchError && (
              <div className="text-status-error text-xs mt-1.5 font-medium">
                {matchError}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              onClick={handleRunMatch}
              loading={matchingLoading}
              disabled={!jdText.trim()}
            >
              {matchingLoading ? "Analyzing Candidate Proof..." : "Verify Candidate Fit"}
            </Button>
            {jdText && (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setJdText("");
                  setMatchResult(null);
                  setSelectedRoleTitle("");
                }}
              >
                Clear
              </Button>
            )}
          </div>

          {/* Match Result Display */}
          {matchResult && (
            <div className="mt-6 p-5 sm:p-6 bg-surface-subtle border border-border-subtle rounded-lg space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
                <div>
                  <div className="text-xs font-medium text-content-muted">
                    Verified Match Score
                  </div>
                  <div
                    className={`text-3xl font-medium tabular-nums tracking-tight mt-0.5 ${
                      matchResult.matchPercentage >= 75 ? "text-status-success" : "text-status-warning"
                    }`}
                  >
                    {matchResult.matchPercentage}%{" "}
                    <span className="text-base font-medium text-content-secondary">
                      ({matchResult.matchLevel} Fit)
                    </span>
                  </div>
                </div>

                <p className="text-sm text-content-secondary max-w-xl leading-relaxed">
                  {matchResult.summary}
                </p>
              </div>

              {/* Strengths Highlights */}
              <div>
                <div className="text-xs font-medium text-content-primary mb-2.5">
                  Verified Candidate Strengths
                </div>
                <div className="grid gap-2">
                  {matchResult.strengths.map((str, i) => (
                    <div
                      key={i}
                      className="text-sm text-content-primary flex items-start gap-2.5"
                    >
                      <Check size={15} strokeWidth={2} className="text-status-success shrink-0 mt-0.5" />
                      <span>{str}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skills Match vs Missing Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Matching Skills */}
                <div className="bg-surface-canvas border border-border-subtle rounded-md p-4">
                  <div className="text-xs font-medium text-status-success mb-3">
                    Matching Skills with Evidence ({matchResult.matchingSkills.length})
                  </div>
                  <div className="grid gap-2.5">
                    {matchResult.matchingSkills.map((m, idx) => (
                      <div
                        key={idx}
                        className="bg-surface-subtle border border-border-subtle rounded-sm p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <strong className="text-sm font-medium text-content-primary">{m.skill}</strong>
                          <Badge variant="neutral">{m.category}</Badge>
                        </div>
                        {m.verifiedEvidence && (
                          <div className="text-xs text-content-secondary leading-relaxed">
                            {m.verifiedEvidence}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="bg-surface-canvas border border-border-subtle rounded-md p-4">
                  <div className="text-xs font-medium text-content-secondary mb-3">
                    Unverified / Growth Areas ({matchResult.missingSkills.length})
                  </div>
                  {matchResult.missingSkills.length === 0 ? (
                    <div className="text-sm text-status-success">
                      No missing requirements detected against this role description.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {matchResult.missingSkills.map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 bg-surface-subtle border border-border-subtle rounded-sm text-xs font-medium text-content-secondary"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Call to Action */}
        <section className="bg-surface-canvas border border-border-subtle rounded-lg p-8 sm:p-10 text-center shadow-subtle">
          <div className="text-xs font-medium text-brand-blue mb-2">
            Evidence-First Engineering Profiles
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-content-primary mb-3">
            Want a Verified Dossier for Your Own Engineering Work
          </h2>
          <p className="text-sm text-content-secondary max-w-xl mx-auto leading-relaxed mb-6">
            SkillTwin connects real repository telemetry, deterministic gap scoring, and ATS resume formatting into a single shareable link.
          </p>

          <div className="flex justify-center gap-3 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              icon={<Zap size={16} strokeWidth={1.5} />}
              onClick={() => onNavigate("signup")}
            >
              Create Your Free Verified Twin
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleCopyLink}
            >
              Share This Dossier
            </Button>
          </div>
        </section>
      </main>

      {/* Clear, Readable Public Dossier Footer with Oversized Brand Fade */}
      <footer
        className="border-t border-border-subtle bg-surface-canvas text-content-secondary overflow-hidden"
        data-testid="public-twin-footer"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          <div className="md:col-span-5 space-y-3.5">
            <SkillTwinLogo size="sm" />
            <p className="text-sm text-content-secondary leading-relaxed max-w-sm">
              Read-only public dossier for <strong className="font-medium text-content-primary">{profile.name}</strong>. Metrics combine linked GitHub repositories with candidate-approved resume records.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-content-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                Live repository evidence
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-blue" />
                Candidate-controlled privacy
              </span>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <div className="text-xs font-mono font-medium text-content-muted">How these figures are derived</div>
            <ul className="space-y-2 text-xs sm:text-sm text-content-secondary">
              <li className="flex items-center justify-between gap-3 border-b border-border-subtle/60 pb-1.5">
                <span>Dossier handle</span>
                <span className="font-mono text-content-primary">@{profile.username}</span>
              </li>
              <li className="flex items-center justify-between gap-3 border-b border-border-subtle/60 pb-1.5">
                <span>Public repositories indexed</span>
                <span className="font-mono tabular-nums text-content-primary">{repoCount}</span>
              </li>
              <li className="flex items-center justify-between gap-3 border-b border-border-subtle/60 pb-1.5">
                <span>Source volume (from repo bytes)</span>
                <span className="font-mono tabular-nums text-content-primary">{locCount > 0 ? `~${locCount.toLocaleString()} LOC` : "Pending scan"}</span>
              </li>
              <li className="text-xs text-content-muted pt-0.5 leading-relaxed">
                Contact email stays hidden unless opted in. Recruiter matching scores only visible verified skills.
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <div className="text-xs font-mono font-medium text-content-muted">Platform &amp; Policies</div>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-2 text-xs sm:text-sm">
              <button type="button" onClick={() => onNavigate("landing")} className="text-left hover:text-content-primary transition-colors duration-200">
                SkillTwin Home
              </button>
              <button type="button" onClick={() => onNavigate("signup")} className="text-left hover:text-content-primary transition-colors duration-200">
                Create Dossier
              </button>
              <button type="button" onClick={() => onNavigate("ai_policy")} className="text-left hover:text-content-primary transition-colors duration-200">
                AI &amp; Verification Policy
              </button>
              <button type="button" onClick={() => onNavigate("privacy")} className="text-left hover:text-content-primary transition-colors duration-200">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onNavigate("terms")} className="text-left hover:text-content-primary transition-colors duration-200">
                Terms of Service
              </button>
              <button type="button" onClick={() => onNavigate("cookies")} className="text-left hover:text-content-primary transition-colors duration-200">
                Cookie Notice
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-content-muted">
            <span>© 2026 SkillTwin Verified Developer Intelligence</span>
            <button
              type="button"
              onClick={() => typeof window !== "undefined" && window.scrollTo?.({ top: 0, behavior: "smooth" })}
              className="font-mono text-content-secondary hover:text-content-primary transition-colors duration-200"
            >
              Top ↑
            </button>
          </div>
        </div>

        <FooterWordmarkBand />
      </footer>
    </div>
  );
};
