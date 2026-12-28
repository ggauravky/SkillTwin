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
  ResumeExtraction,
  ResumeOptimizationReport,
  SafeUser,
  SkillMatrix,
} from "@skilltwin/contracts";

export interface SavedLatexEditorState {
  texCode: string;
  templateId: LatexTemplateId;
  font: LatexFontId;
  margin: LatexMargin;
  resumeId?: string;
}

export const WORKSPACE_CACHE_KEY = "skilltwin_workspace_cache_v1";
const WORKSPACE_CACHE_VERSION = 1;
const MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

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
  updatedAt: number;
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
  } catch {
    // Ignore storage restrictions
  }
}
