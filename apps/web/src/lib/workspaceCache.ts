import type {
  AnalyzedRepository,
  CareerReadinessReport,
  GapAnalysisReport,
  GithubEvidenceReport,
  InterviewHistoryItem,
  InterviewSessionState,
  JobAnalysis,
  JobExtraction,
  JobSpecificTailoredResume,
  LatexFontId,
  LatexMargin,
  LatexTemplateId,
  ProjectBlueprint,
  ProjectRecommendationReport,
  PublicTwinProfile,
  ResumeExtraction,
  ResumeOptimizationReport,
  SafeUser,
  SkillMatrix,
} from "@skilltwin/contracts";
import type { GitHubContributionSummary } from "../api/client.js";

export interface SavedLatexEditorState {
  texCode: string;
  templateId: LatexTemplateId;
  font: LatexFontId;
  margin: LatexMargin;
  resumeId?: string;
}

// Persist the active user's workspace locally so browser refreshes show dashboards and
// artifacts immediately while background Redis/Mongo rehydration runs in `App.tsx`.
export const WORKSPACE_CACHE_KEY = "skilltwin_workspace_cache_v1";
export const GITHUB_CONTRIB_CACHE_KEY = "skilltwin_github_contrib_cache_v1";
export const PUBLIC_TWIN_CACHE_KEY = "skilltwin_public_twin_cache_v1";
const WORKSPACE_CACHE_VERSION = 1;
const MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const GITHUB_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours max stale window
export const GITHUB_CACHE_FRESH_MS = 2 * 60 * 1000; // Background AJAX refresh if older than 2 min
const PUBLIC_TWIN_CACHE_MAX_AGE_MS = 15 * 60 * 1000; // 15 min matching API Redis TTL

export interface WorkspaceSnapshot {
  version: number;
  clerkId?: string;
  currentUser: SafeUser | null;
  resume: ResumeExtraction | null;
  matrix: SkillMatrix | null;
  job: JobExtraction | null;
  jobAnalysis: JobAnalysis | null;
  gapReport: GapAnalysisReport | null;
  optimization: ResumeOptimizationReport | null;
  tailoredResume: JobSpecificTailoredResume | null;
  editedResumeDraft?: ResumeExtraction | null;
  savedLatexState?: SavedLatexEditorState | null;
  readinessReport: CareerReadinessReport | null;
  interviewSession: InterviewSessionState | null;
  interviewHistory: InterviewHistoryItem[];
  projectRecommendations: ProjectRecommendationReport | null;
  activeBlueprint: ProjectBlueprint | null;
  githubReport: GithubEvidenceReport | null;
  analyzedRepositories: AnalyzedRepository[];
  githubUsername: string;
  githubContributions?: GitHubContributionSummary | null;
  updatedAt: number;
}

interface CachedGithubEntry {
  summary: GitHubContributionSummary;
  cachedAt: number;
}

export function loadGithubContribCache(
  username: string
): { summary: GitHubContributionSummary; isFresh: boolean } | null {
  const clean = (username || "").trim().replace(/^@+/, "").toLowerCase();
  if (!clean || typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(GITHUB_CONTRIB_CACHE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw) as Record<string, CachedGithubEntry>;
    const entry = store?.[clean];
    if (!entry?.summary || typeof entry.cachedAt !== "number") return null;

    const age = Date.now() - entry.cachedAt;
    if (age > GITHUB_CACHE_MAX_AGE_MS) {
      delete store[clean];
      window.localStorage.setItem(GITHUB_CONTRIB_CACHE_KEY, JSON.stringify(store));
      return null;
    }

    return {
      summary: entry.summary,
      isFresh: age <= GITHUB_CACHE_FRESH_MS,
    };
  } catch {
    return null;
  }
}

export function saveGithubContribCache(summary: GitHubContributionSummary): void {
  const clean = (summary?.username || "").trim().replace(/^@+/, "").toLowerCase();
  if (!clean || typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(GITHUB_CONTRIB_CACHE_KEY);
    const store: Record<string, CachedGithubEntry> = raw ? JSON.parse(raw) : {};
    store[clean] = {
      summary,
      cachedAt: Date.now(),
    };

    // Keep at most the 5 most recently inspected GitHub profiles in localStorage
    const entries = Object.entries(store).sort((a, b) => b[1].cachedAt - a[1].cachedAt);
    const trimmed = Object.fromEntries(entries.slice(0, 5));
    window.localStorage.setItem(GITHUB_CONTRIB_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

interface CachedPublicTwinEntry {
  profile: PublicTwinProfile;
  cachedAt: number;
}

export function loadPublicTwinCache(username: string): PublicTwinProfile | null {
  const clean = (username || "").trim().replace(/^@+/, "").toLowerCase();
  if (!clean || typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(PUBLIC_TWIN_CACHE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw) as Record<string, CachedPublicTwinEntry>;
    const entry = store?.[clean];
    if (!entry?.profile || typeof entry.cachedAt !== "number") return null;

    if (Date.now() - entry.cachedAt > PUBLIC_TWIN_CACHE_MAX_AGE_MS) {
      delete store[clean];
      window.localStorage.setItem(PUBLIC_TWIN_CACHE_KEY, JSON.stringify(store));
      return null;
    }
    return entry.profile;
  } catch {
    return null;
  }
}

export function savePublicTwinCache(profile: PublicTwinProfile): void {
  const clean = (profile?.username || "").trim().replace(/^@+/, "").toLowerCase();
  if (!clean || typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(PUBLIC_TWIN_CACHE_KEY);
    const store: Record<string, CachedPublicTwinEntry> = raw ? JSON.parse(raw) : {};
    store[clean] = {
      profile,
      cachedAt: Date.now(),
    };

    const entries = Object.entries(store).sort((a, b) => b[1].cachedAt - a[1].cachedAt);
    const trimmed = Object.fromEntries(entries.slice(0, 8));
    window.localStorage.setItem(PUBLIC_TWIN_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function loadWorkspaceSnapshot(): WorkspaceSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceSnapshot;
    if (!parsed || parsed.version !== WORKSPACE_CACHE_VERSION) {
      window.localStorage.removeItem(WORKSPACE_CACHE_KEY);
      return null;
    }
    if (typeof parsed.updatedAt === "number" && Date.now() - parsed.updatedAt > MAX_CACHE_AGE_MS) {
      window.localStorage.removeItem(WORKSPACE_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveWorkspaceSnapshot(
  snapshot: Omit<WorkspaceSnapshot, "version" | "updatedAt">
): void {
  if (typeof window === "undefined" || !snapshot.currentUser) return;
  try {
    const payload: WorkspaceSnapshot = {
      ...snapshot,
      clerkId: snapshot.currentUser.clerkId || snapshot.clerkId,
      version: WORKSPACE_CACHE_VERSION,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(WORKSPACE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearWorkspaceSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WORKSPACE_CACHE_KEY);
    window.localStorage.removeItem(GITHUB_CONTRIB_CACHE_KEY);
    window.localStorage.removeItem(PUBLIC_TWIN_CACHE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
