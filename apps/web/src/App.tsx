import React, { useState, useEffect, useRef } from "react";
import { useAuth, useUser, useClerk } from "@clerk/react";
import { Shell } from "./components/layout/Shell.js";
import { SkillTwinLogo } from "./components/common/SkillTwinLogo.js";
import { useClerkRuntime } from "./context/ClerkRuntimeContext.js";
import { LandingPage } from "./components/landing/LandingPage.js";
import { DashboardView } from "./components/dashboard/DashboardView.js";
import { ResumeUploadView } from "./components/resume/ResumeUploadView.js";
import { ResumeStructuredView } from "./components/resume/ResumeStructuredView.js";
import { SkillMatrixView } from "./components/matrix/SkillMatrixView.js";
import { JobUploadView } from "./components/job/JobUploadView.js";
import { JobAnalysisView } from "./components/job/JobAnalysisView.js";
import { GapAnalysisView } from "./components/gap/GapAnalysisView.js";
import { ResumeOptimizerView } from "./components/optimizer/ResumeOptimizerView.js";
import { JobSpecificResumeView } from "./components/tailoring/JobSpecificResumeView.js";
import { InterviewSimulatorView } from "./components/simulator/InterviewSimulatorView.js";
import { ProjectRecommendationsView } from "./components/projects/ProjectRecommendationsView.js";
import { EvidencePageView } from "./components/evidence/EvidencePageView.js";
import { LatexStudioView } from "./components/latex/LatexStudioView.js";
import { SignupView } from "./components/auth/SignupView.js";
import { LoginView } from "./components/auth/LoginView.js";
import { ProfileView } from "./components/profile/ProfileView.js";
import { PublicTwinView } from "./components/public/PublicTwinView.js";
import { PolicyPageView } from "./components/legal/PolicyPageView.js";
import {
  clearWorkspaceSnapshot,
  loadWorkspaceSnapshot,
  saveWorkspaceSnapshot,
  type SavedLatexEditorState,
} from "./lib/workspaceCache.js";
import {
  uploadResumeFile,
  uploadResumeText,
  uploadJobFile,
  uploadJobText,
  getLatestResume,
  getResumeMatrix,
  getLatestJob,
  getLatestGapReport,
  compareGap,
  optimizeResume,
  tailorResume,
  evaluateReadiness,
  startInterviewSession,
  submitInterviewAnswer,
  getInterviewSession,
  getInterviewHistory,
  getProjectRecommendations,
  generateProjectBlueprint as apiGenerateProjectBlueprint,
  connectGithub,
  compareGithubEvidence as apiCompareGithubEvidence,
  getLatestGithubReport,
  getGithubRepositories,
  getGithubStatus,
  getCurrentUser,
  setAuthTokenGetter,
  type GitHubContributionSummary,
  ApiError,
} from "./api/client.js";
import type { ActiveScreen } from "./types/navigation.js";
import {
  computeCareerReadiness,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  generateFinalInterviewReport,
  generateProjectRecommendations as localGenerateProjectRecommendations,
  generateProjectBlueprint as localGenerateProjectBlueprint,
  compareGithubEvidence as localCompareGithubEvidence,
  type ResumeExtraction,
  type SkillMatrix,
  type JobExtraction,
  type JobAnalysis,
  type GapAnalysisReport,
  type ResumeOptimizationReport,
  type JobSpecificTailoredResume,
  type CareerReadinessReport,
  type InterviewSessionState,
  type InterviewHistoryItem,
  type SimulatorExchange,
  type ProjectRecommendationReport,
  type ProjectBlueprint,
  type GithubEvidenceReport,
  type AnalyzedRepository,
  type SafeUser,
} from "@skilltwin/contracts";

// Support vanity handle URLs (`/@handle`, `/p/handle`, `/twin/handle`) across both
// clean History paths and older `#/` hash links shared before the router cleanup.
const extractPublicUsername = (pathname: string, hash = ""): string => {
  const pathClean = pathname.replace(/^\/+|\/+$/g, "").split("?")[0].trim();
  if (pathClean.startsWith("@")) {
    return pathClean.slice(1);
  }
  if (pathClean.startsWith("p/")) {
    return pathClean.slice(2);
  }
  if (pathClean.startsWith("twin/")) {
    return pathClean.slice(5);
  }

  const hashClean = hash.replace(/^#\/?/, "").split("?")[0].trim();
  if (hashClean.startsWith("@")) {
    return hashClean.slice(1);
  }
  if (hashClean.startsWith("p/")) {
    return hashClean.slice(2);
  }
  if (hashClean.startsWith("twin/")) {
    return hashClean.slice(5);
  }
  return "";
};

const parseRouteSegment = (rawSegment: string, activeScreen?: ActiveScreen): ActiveScreen => {
  const clean = rawSegment.replace(/^[/#]+/, "").split("?")[0].split("#")[0].toLowerCase().trim();
  if (clean.startsWith("@") || clean.startsWith("p/") || clean.startsWith("twin/")) {
    return "public_twin";
  }
  switch (clean) {
    case "login":
      return "login";
    case "signup":
    case "register":
      return "signup";
    case "sso-callback":
    case "factor-one":
    case "factor-two":
    case "reset-password":
    case "verify-email-address":
    case "verify":
    case "continue":
      return activeScreen === "signup" ? "signup" : "login";
    case "profile":
      return "profile";
    case "settings":
      return "settings";
    case "dashboard":
      return "dashboard";
    case "resume":
    case "resume-upload":
      return "resume_upload";
    case "resume-view":
      return "resume_view";
    case "skills":
    case "skill-matrix":
      return "skill_matrix";
    case "job":
    case "job-analysis":
    case "jd-analysis":
      return "jd_analysis";
    case "job-upload":
    case "jd-upload":
      return "jd_upload";
    case "gap-analysis":
    case "gaps":
      return "gap_analysis";
    case "recommendations":
    case "resume-improvement":
      return "resume_improvement";
    case "tailored":
    case "tailored-resume":
    case "tailoring":
      return "tailored_resume";
    case "interview":
    case "interview-simulator":
    case "interview_simulator":
    case "simulator":
      return "interview_simulator";
    case "projects":
    case "project-recommendations":
    case "project_recommendations":
    case "recommended-projects":
      return "project_recommendations";
    case "evidence":
    case "evidence-page":
    case "github-evidence":
    case "github":
      return "evidence";
    case "latex":
    case "latex-studio":
    case "latex_studio":
      return "latex_studio";
    case "privacy":
    case "privacy-policy":
      return "privacy";
    case "terms":
    case "terms-of-service":
      return "terms";
    case "cookies":
    case "cookie-policy":
      return "cookies";
    case "ai-policy":
    case "ai_policy":
    case "transparency":
      return "ai_policy";
    case "landing":
    case "home":
    case "":
      return "landing";
    default:
      return "landing";
  }
};

const screenToPath = (screen: ActiveScreen, publicHandle?: string): string => {
  switch (screen) {
    case "landing":
      return "/";
    case "login":
      return "/login";
    case "signup":
      return "/signup";
    case "profile":
      return "/profile";
    case "settings":
      return "/settings";
    case "dashboard":
      return "/dashboard";
    case "resume":
    case "resume_upload":
      return "/resume";
    case "resume_view":
      return "/resume-view";
    case "skills":
    case "skill_matrix":
      return "/skills";
    case "job_analysis":
    case "jd_analysis":
      return "/job-analysis";
    case "jd_upload":
      return "/job-upload";
    case "gap_analysis":
      return "/gap-analysis";
    case "recommendations":
    case "resume_improvement":
      return "/recommendations";
    case "tailored_resume":
      return "/tailored-resume";
    case "interview_simulator":
      return "/interview-simulator";
    case "project_recommendations":
      return "/projects";
    case "evidence":
      return "/evidence";
    case "latex_studio":
      return "/latex-studio";
    case "privacy":
      return "/privacy";
    case "terms":
      return "/terms";
    case "cookies":
      return "/cookies";
    case "ai_policy":
      return "/ai-policy";
    case "public_twin": {
      const cleanHandle = (publicHandle || "").trim().replace(/^@+/, "");
      return cleanHandle ? `/@${cleanHandle}` : "/";
    }
  }
};

const parseLocation = (
  pathname: string,
  hash: string,
  activeScreen?: ActiveScreen
): ActiveScreen => {
  const pathUser = extractPublicUsername(pathname, "");
  if (pathUser) {
    return "public_twin";
  }

  const normalizedPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (normalizedPath === "/login" || normalizedPath.startsWith("/login/")) {
    return "login";
  }
  if (
    normalizedPath === "/signup" ||
    normalizedPath.startsWith("/signup/") ||
    normalizedPath === "/register"
  ) {
    return "signup";
  }

  const hashClean = hash.replace(/^#\/?/, "").split("?")[0].toLowerCase().trim();
  if (hashClean) {
    return parseRouteSegment(hashClean, activeScreen);
  }

  if (normalizedPath !== "/") {
    return parseRouteSegment(normalizedPath.slice(1), activeScreen);
  }

  return "landing";
};

function syncBrowserUrlForScreen(
  screen: ActiveScreen,
  replace = false,
  publicHandle?: string
): void {
  if (typeof window === "undefined") return;
  try {
    if (screen === "login") {
      const normalized = window.location.pathname.toLowerCase();
      if (!normalized.startsWith("/login") || window.location.hash) {
        const search = window.location.search || "";
        window.history[replace ? "replaceState" : "pushState"](null, "", `/login${search}`);
      }
      return;
    }
    if (screen === "signup") {
      const normalized = window.location.pathname.toLowerCase();
      if (!normalized.startsWith("/signup") || window.location.hash) {
        const search = window.location.search || "";
        window.history[replace ? "replaceState" : "pushState"](null, "", `/signup${search}`);
      }
      return;
    }

    const targetPath = screenToPath(screen, publicHandle);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history[replace ? "replaceState" : "pushState"](null, "", targetPath);
    }
  } catch {
    // Ignore in restricted environments
  }
}

export const App: React.FC = () => {
  const { publishableKey, isResolvingKey } = useClerkRuntime();
  const hasClerkKey = Boolean(publishableKey);
  const { isLoaded: clerkLoaded, isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [initialCache] = useState(() => loadWorkspaceSnapshot());
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(() => initialCache?.currentUser ?? null);
  const currentUserRef = useRef<SafeUser | null>(currentUser);
  currentUserRef.current = currentUser;
  const [authLoading, setAuthLoading] = useState<boolean>(
    () => (hasClerkKey || isResolvingKey) && !initialCache?.currentUser
  );
  const [currentScreen, setCurrentScreen] = useState<ActiveScreen>(() => {
    if (typeof window === "undefined") {
      return initialCache?.currentUser ? "dashboard" : "landing";
    }
    const parsed = parseLocation(window.location.pathname, window.location.hash);
    if (
      initialCache?.currentUser &&
      (parsed === "landing" || parsed === "login" || parsed === "signup")
    ) {
      return "dashboard";
    }
    return parsed;
  });
  const [publicUsername, setPublicUsername] = useState<string>(() =>
    typeof window !== "undefined"
      ? extractPublicUsername(window.location.pathname, window.location.hash)
      : ""
  );
  const [resume, setResume] = useState<ResumeExtraction | null>(() => initialCache?.resume ?? null);
  const [matrix, setMatrix] = useState<SkillMatrix | null>(() => initialCache?.matrix ?? null);
  const [job, setJob] = useState<JobExtraction | null>(() => initialCache?.job ?? null);
  const [jobAnalysis, setJobAnalysis] = useState<JobAnalysis | null>(() => initialCache?.jobAnalysis ?? null);
  const [gapReport, setGapReport] = useState<GapAnalysisReport | null>(() => initialCache?.gapReport ?? null);
  const [optimization, setOptimization] = useState<ResumeOptimizationReport | null>(() => initialCache?.optimization ?? null);
  const [tailoredResume, setTailoredResume] = useState<JobSpecificTailoredResume | null>(() => initialCache?.tailoredResume ?? null);
  const [editedResumeDraft, setEditedResumeDraft] = useState<ResumeExtraction | null>(() => initialCache?.editedResumeDraft ?? null);
  const [savedLatexState, setSavedLatexState] = useState<SavedLatexEditorState | null>(() => initialCache?.savedLatexState ?? null);
  const [readinessReport, setReadinessReport] = useState<CareerReadinessReport | null>(() => initialCache?.readinessReport ?? null);
  const [interviewSession, setInterviewSession] = useState<InterviewSessionState | null>(() => initialCache?.interviewSession ?? null);
  const [interviewHistory, setInterviewHistory] = useState<InterviewHistoryItem[]>(() => initialCache?.interviewHistory ?? []);
  const [projectRecommendations, setProjectRecommendations] = useState<ProjectRecommendationReport | null>(() => initialCache?.projectRecommendations ?? null);
  const [activeBlueprint, setActiveBlueprint] = useState<ProjectBlueprint | null>(() => initialCache?.activeBlueprint ?? null);
  const [githubReport, setGithubReport] = useState<GithubEvidenceReport | null>(() => initialCache?.githubReport ?? null);
  const [analyzedRepositories, setAnalyzedRepositories] = useState<AnalyzedRepository[]>(() => initialCache?.analyzedRepositories ?? []);
  const [githubUsername, setGithubUsername] = useState<string>(() => initialCache?.githubUsername ?? "");
  const [githubContributions, setGithubContributions] = useState<GitHubContributionSummary | null>(
    () => initialCache?.githubContributions ?? null
  );
  const [githubToken, setGithubToken] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [workspaceSyncing, setWorkspaceSyncing] = useState(false);
  const [backgroundSyncing, setBackgroundSyncing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadUserData = async (showSkeleton = false) => {
    if (showSkeleton) {
      setWorkspaceSyncing(true);
    } else {
      setBackgroundSyncing(true);
    }
    try {
      const latestResume = await getLatestResume();
      if (latestResume) {
        setResume(latestResume);
        const matrixData = await getResumeMatrix(latestResume.id);
        if (matrixData) setMatrix(matrixData);
      }
      const latestJobData = await getLatestJob();
      if (latestJobData) {
        setJob(latestJobData.job);
        setJobAnalysis(latestJobData.analysis);
      }
      try {
        const latestGap = await getLatestGapReport();
        if (latestGap) setGapReport(latestGap);
      } catch {
        // no gap report yet
      }
    } catch {
      // quiet fallback
    } finally {
      if (showSkeleton) {
        setWorkspaceSyncing(false);
      } else {
        setBackgroundSyncing(false);
      }
    }
  };

  // Register Clerk's getToken callback with API client
  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  // Synchronize Clerk authentication state with SkillTwin backend profile (stale-while-revalidate on refresh)
  useEffect(() => {
    if (isResolvingKey) {
      if (!currentUser) setAuthLoading(true);
      return;
    }

    if (!hasClerkKey) {
      setAuthLoading(false);
      return;
    }

    if (!clerkLoaded) {
      return;
    }

    let cancelled = false;

    if (!isSignedIn) {
      clearWorkspaceSnapshot();
      setCurrentUser(null);
      setAuthLoading(false);
      return;
    }

    // Evict stale snapshot immediately if another Clerk user signed in
    if (clerkUser?.id && currentUser?.clerkId && currentUser.clerkId !== clerkUser.id) {
      clearWorkspaceSnapshot();
      setCurrentUser(null);
      setResume(null);
      setMatrix(null);
      setJob(null);
      setJobAnalysis(null);
      setGapReport(null);
      setOptimization(null);
      setTailoredResume(null);
      setReadinessReport(null);
    }

    // Only show full-page auth blocker when no cached user exists yet
    if (!currentUser) {
      setAuthLoading(true);
    }

    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        if (user) {
          setCurrentUser(user);
          if (user.githubUsername) {
            setGithubUsername((prev) => prev || user.githubUsername || "");
          }
          // Only show the full dashboard skeleton on a fresh sign-in without a cached session;
          // browser refreshes reuse the cached snapshot and sync artifacts silently via AJAX.
          const hasCachedSession = Boolean(
            initialCache?.currentUser &&
              (!clerkUser?.id || initialCache.currentUser.clerkId === clerkUser.id)
          );
          void loadUserData(!hasCachedSession);
        } else if (clerkUser) {
          const email = clerkUser.primaryEmailAddress?.emailAddress || "";
          const name = clerkUser.fullName || clerkUser.firstName || clerkUser.username || email.split("@")[0] || "Developer";
          const slug = (clerkUser.username || name || "developer").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24) || "developer";
          setCurrentUser((prev) =>
            prev && prev.clerkId === clerkUser.id
              ? prev
              : {
                  id: clerkUser.id,
                  clerkId: clerkUser.id,
                  name,
                  username: slug,
                  email: email || `${clerkUser.id}@clerk.local`,
                  emailVerified: clerkUser.primaryEmailAddress?.verification?.status === "verified",
                  emailVerifiedAt: null,
                  avatarUrl: clerkUser.imageUrl || "",
                  profile: {
                    headline: "",
                    targetRole: "Full Stack Developer",
                    bio: "",
                  },
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  lastLoginAt: new Date().toISOString(),
                }
          );
        }
      })
      .catch(() => {
        if (!cancelled && !currentUser) setCurrentUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasClerkKey, isResolvingKey, clerkLoaded, isSignedIn, clerkUser?.id]);

  // Persist workspace artifacts smoothly across browser refreshes
  useEffect(() => {
    if (!currentUser) return;
    saveWorkspaceSnapshot({
      clerkId: currentUser.clerkId,
      currentUser,
      resume,
      matrix,
      job,
      jobAnalysis,
      gapReport,
      optimization,
      tailoredResume,
      editedResumeDraft,
      savedLatexState,
      readinessReport,
      interviewSession,
      interviewHistory,
      projectRecommendations,
      activeBlueprint,
      githubReport,
      analyzedRepositories,
      githubUsername,
      githubContributions,
    });
  }, [
    currentUser,
    resume,
    matrix,
    job,
    jobAnalysis,
    gapReport,
    optimization,
    tailoredResume,
    editedResumeDraft,
    savedLatexState,
    readinessReport,
    interviewSession,
    interviewHistory,
    projectRecommendations,
    activeBlueprint,
    githubReport,
    analyzedRepositories,
    githubUsername,
    githubContributions,
  ]);

  const isPublicScreen = (screen: ActiveScreen): boolean => {
    return [
      "landing",
      "login",
      "signup",
      "public_twin",
      "privacy",
      "terms",
      "cookies",
      "ai_policy",
    ].includes(screen);
  };

  // Route protection: unauthenticated users cannot open workspace screens;
  // authenticated users cannot return to landing, login, or signup.
  useEffect(() => {
    if (authLoading) return;

    if (!currentUser && !isPublicScreen(currentScreen)) {
      setCurrentScreen("login");
      syncBrowserUrlForScreen("login", true);
    } else if (
      currentUser &&
      (currentScreen === "landing" || currentScreen === "login" || currentScreen === "signup")
    ) {
      setCurrentScreen("dashboard");
      syncBrowserUrlForScreen("dashboard", true);
    }
  }, [currentUser, currentScreen, authLoading]);

  // Keep browser URL normalized without hash (#)
  useEffect(() => {
    if (currentScreen === "public_twin") {
      syncBrowserUrlForScreen("public_twin", true, publicUsername || currentUser?.username || "");
    } else if (currentScreen === "login" || currentScreen === "signup" || (typeof window !== "undefined" && window.location.hash)) {
      syncBrowserUrlForScreen(currentScreen, true);
    }
  }, [currentScreen, publicUsername, currentUser?.username]);

  // Clean History API path routing synchronization (normalizes legacy #/ URLs too)
  useEffect(() => {
    const syncFromLocation = () => {
      if (typeof window !== "undefined") {
        const { pathname, hash } = window.location;
        const userSlug = extractPublicUsername(pathname, hash);
        if (userSlug) {
          setPublicUsername(userSlug);
        }

        setCurrentScreen((prev) => {
          const parsed = parseLocation(pathname, hash, prev);
          if (
            currentUserRef.current &&
            (parsed === "landing" || parsed === "login" || parsed === "signup")
          ) {
            syncBrowserUrlForScreen("dashboard", true);
            return "dashboard";
          }
          if (hash) {
            syncBrowserUrlForScreen(parsed, true, userSlug);
          }
          return parsed;
        });
      }
    };

    syncFromLocation();

    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", syncFromLocation);
      window.addEventListener("popstate", syncFromLocation);
      window.addEventListener("skilltwin:navigate", syncFromLocation);
      return () => {
        window.removeEventListener("hashchange", syncFromLocation);
        window.removeEventListener("popstate", syncFromLocation);
        window.removeEventListener("skilltwin:navigate", syncFromLocation);
      };
    }
  }, []);

  const handleNavigate = (screen: ActiveScreen) => {
    let resolved: ActiveScreen =
      screen === "resume"
        ? "resume_upload"
        : screen === "skills"
        ? "skill_matrix"
        : screen === "job_analysis"
        ? "jd_analysis"
        : screen === "recommendations"
        ? "resume_improvement"
        : screen;

    if (
      currentUserRef.current &&
      (resolved === "landing" || resolved === "login" || resolved === "signup")
    ) {
      resolved = "dashboard";
    }

    if (resolved === "gap_analysis" && matrix && job && !gapReport) {
      handleRunGapAnalysis();
      return;
    }
    if (resolved === "resume_improvement" && (resume || matrix) && (job || gapReport) && !optimization) {
      handleRunResumeOptimization();
      return;
    }
    if (resolved === "tailored_resume" && (resume || matrix) && (job || gapReport) && !tailoredResume) {
      handleRunJobTailoring();
      return;
    }
    const nextPublicSlug =
      resolved === "public_twin" && typeof window !== "undefined"
        ? extractPublicUsername(window.location.pathname, window.location.hash) ||
          publicUsername ||
          currentUserRef.current?.username ||
          ""
        : undefined;
    if (nextPublicSlug) {
      setPublicUsername(nextPublicSlug);
    }
    setCurrentScreen(resolved);
    syncBrowserUrlForScreen(resolved, false, nextPublicSlug);

    if (typeof window !== "undefined") {
      try {
        if (typeof window.scrollTo === "function") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch {
        // Ignore in test environments without full scroll behavior support
      }
    }
  };

  const resetWorkspaceData = () => {
    clearWorkspaceSnapshot();
    setResume(null);
    setMatrix(null);
    setJob(null);
    setJobAnalysis(null);
    setGapReport(null);
    setOptimization(null);
    setTailoredResume(null);
    setEditedResumeDraft(null);
    setSavedLatexState(null);
    setReadinessReport(null);
    setInterviewSession(null);
    setInterviewHistory([]);
    setProjectRecommendations(null);
    setActiveBlueprint(null);
    setGithubReport(null);
    setAnalyzedRepositories([]);
    setGithubUsername("");
    setGithubContributions(null);
    setGithubToken("");
    setApiError(null);
  };

  const handleReset = () => {
    resetWorkspaceData();
    if (!currentUserRef.current) {
      setCurrentScreen("landing");
      syncBrowserUrlForScreen("landing", true);
    } else {
      setCurrentScreen("dashboard");
      syncBrowserUrlForScreen("dashboard", true);
    }
  };

  const handleLogout = async () => {
    resetWorkspaceData();
    try {
      await signOut();
    } catch (err) {
      console.error("Logout error:", err);
    }
    currentUserRef.current = null;
    setCurrentUser(null);
    setCurrentScreen("landing");
    syncBrowserUrlForScreen("landing", true);
  };

  const handleUploadResumeFile = async (file: File) => {
    setLoading(true);
    setApiError(null);

    try {
      const result = await uploadResumeFile(file);
      setResume(result.resume);
      setMatrix(result.matrix);
      setEditedResumeDraft(null);
      setSavedLatexState(null);
      setLoading(false);
      setCurrentScreen("resume_upload");
    } catch (err: any) {
      setApiError(err.message || "Failed to process resume file. Please ensure it is a valid PDF or text document.");
      setLoading(false);
    }
  };

  const handleUploadResumeText = async (fileName: string, text: string) => {
    setLoading(true);
    setApiError(null);

    try {
      const result = await uploadResumeText(fileName, text);
      setResume(result.resume);
      setMatrix(result.matrix);
      setEditedResumeDraft(null);
      setSavedLatexState(null);
      setLoading(false);
      setCurrentScreen("resume_upload");
    } catch (err: any) {
      setApiError(err.message || "Failed to analyze resume text. Please ensure backend is running.");
      setLoading(false);
    }
  };

  const handleUploadJobFile = async (file: File, title?: string, company?: string) => {
    setLoading(true);
    setApiError(null);

    try {
      const result = await uploadJobFile(file, title, company);
      setJob(result.job);
      setJobAnalysis(result.analysis);
      setLoading(false);
      setCurrentScreen("jd_analysis");
    } catch (err: any) {
      setApiError(err.message || "Failed to process job description file. Please ensure it is a valid PDF or text document.");
      setLoading(false);
    }
  };

  const handleUploadJobText = async (title: string, company: string, text: string) => {
    setLoading(true);
    setApiError(null);

    try {
      const result = await uploadJobText(title, company, text);
      setJob(result.job);
      setJobAnalysis(result.analysis);
      setLoading(false);
      setCurrentScreen("jd_analysis");
    } catch (err: any) {
      setApiError(err.message || "Failed to analyze job description text. Please ensure backend is running.");
      setLoading(false);
    }
  };

  const handleRunGapAnalysis = async () => {
    if (!matrix || !job) {
      setApiError("Please ensure both your resume and a target job description are ingested before running gap analysis.");
      setCurrentScreen(matrix ? "jd_upload" : "resume_upload");
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const report = await compareGap(matrix, job, matrix.resumeId, job.id);
      setGapReport(report);
      setLoading(false);
      setCurrentScreen("gap_analysis");
    } catch (err: any) {
      setApiError(err.message || "Failed to execute gap comparison.");
      setLoading(false);
    }
  };

  const handleRunResumeOptimization = async () => {
    if (!resume || !matrix || !job) {
      setApiError("Please ensure both your resume and target job description are ingested before optimizing.");
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const report = await optimizeResume(
        resume,
        matrix,
        job,
        gapReport || undefined,
        resume.id,
        job.id
      );
      setOptimization(report);
      setLoading(false);
      setCurrentScreen("resume_improvement");
    } catch (err: any) {
      setApiError(err.message || "Resume optimization failed.");
      setLoading(false);
    }
  };

  const handleRunJobTailoring = async () => {
    if (!resume || !matrix || !job) {
      setApiError("Please ensure both your resume and target job description are ingested before tailoring.");
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const result = await tailorResume(
        resume,
        matrix,
        job,
        gapReport || undefined,
        resume.id,
        job.id
      );
      setTailoredResume(result);
      setLoading(false);
      setCurrentScreen("tailored_resume");
    } catch (err: any) {
      setApiError(err.message || "Resume tailoring failed.");
      setLoading(false);
    }
  };

  const handleEvaluateReadiness = async () => {
    if (!matrix || !resume || !job) {
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const rep = await evaluateReadiness(matrix, resume, job, gapReport || undefined);
      setReadinessReport(rep);
      setLoading(false);
    } catch (err: any) {
      console.warn("Live readiness evaluation failed, calculating locally:", err);
      const rep = computeCareerReadiness({
        matrix,
        resume,
        job,
        gapReport,
      });
      setReadinessReport(rep);
      setLoading(false);
    }
  };

  const handleStartNewInterview = async (options?: { customCount?: number }) => {
    if (!resume || !job || !matrix) {
      setApiError("Please upload your resume and a target job before launching an interview session.");
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const newSession = await startInterviewSession({
        resumeId: resume.id,
        jobId: job.id,
        customQuestionsCount: options?.customCount || 5,
      });
      setInterviewSession(newSession);
      try {
        const hist = await getInterviewHistory();
        setInterviewHistory(hist);
      } catch {
        // preserve local history
      }
      setCurrentScreen("interview_simulator");
      if (typeof window !== "undefined") {
        window.location.hash = "#/interview-simulator";
      }
      setLoading(false);
    } catch (err: any) {
      console.warn("Live interview start failed, falling back to local deterministic generation:", err);
      const questions = generateInterviewQuestions({
        resume,
        matrix,
        job,
        gapReport: (gapReport || undefined) as any,
        customCount: options?.customCount || 5,
      });

      const fallbackSession: InterviewSessionState = {
        id: `sim-${Date.now()}`,
        resumeId: resume.id,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company || "Target Company",
        status: "in_progress",
        currentStepIndex: 0,
        totalSteps: questions.length,
        currentQuestion: questions[0] || null,
        plannedQuestions: questions,
        exchanges: [],
        finalReport: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setInterviewSession(fallbackSession);
      setCurrentScreen("interview_simulator");
      if (typeof window !== "undefined") {
        window.location.hash = "#/interview-simulator";
      }
      setLoading(false);
    }
  };

  const handleSubmitInterviewAnswer = async (params: {
    sessionId: string;
    questionId: string;
    answer: string;
  }) => {
    setLoading(true);
    setApiError(null);

    try {
      const result = await submitInterviewAnswer(params);
      setInterviewSession(result.session);
      try {
        const hist = await getInterviewHistory();
        setInterviewHistory(hist);
      } catch {
        // preserve local
      }
      setLoading(false);
    } catch (err: any) {
      console.warn("Live answer evaluation failed, falling back to local evaluation:", err);
      if (interviewSession && interviewSession.currentQuestion && resume && matrix && job) {
        const q = interviewSession.currentQuestion;
        const evaluation = evaluateInterviewAnswer({
          question: q,
          answer: params.answer,
          previousExchanges: interviewSession.exchanges,
          resume,
          matrix,
          job,
          gapReport: gapReport || undefined,
        });

        const exchange: SimulatorExchange = {
          id: `ex-${Date.now()}`,
          step: interviewSession.exchanges.length + 1,
          question: q,
          answer: params.answer.trim(),
          evaluation,
          timestamp: new Date().toISOString(),
        };

        const updatedExchanges = [...interviewSession.exchanges, exchange];
        const nextIndex = interviewSession.currentStepIndex + 1;
        const isNowCompleted = nextIndex >= interviewSession.plannedQuestions.length;

        const updatedSession: InterviewSessionState = {
          ...interviewSession,
          currentStepIndex: nextIndex,
          currentQuestion: isNowCompleted ? null : interviewSession.plannedQuestions[nextIndex],
          status: isNowCompleted ? "completed" : "in_progress",
          exchanges: updatedExchanges,
          finalReport: isNowCompleted
            ? generateFinalInterviewReport({
                sessionId: interviewSession.id,
                jobTitle: interviewSession.jobTitle,
                company: interviewSession.company,
                exchanges: updatedExchanges,
              })
            : null,
          updatedAt: new Date().toISOString(),
        };

        setInterviewSession(updatedSession);

        if (isNowCompleted && updatedSession.finalReport) {
          const newHistItem: InterviewHistoryItem = {
            id: updatedSession.id,
            jobTitle: updatedSession.jobTitle,
            company: updatedSession.company,
            status: "completed",
            overallScore: updatedSession.finalReport.overallScore,
            completedQuestionsCount: updatedExchanges.length,
            totalQuestionsCount: updatedSession.totalSteps,
            createdAt: updatedSession.createdAt,
            completedAt: updatedSession.finalReport.completedAt,
          };
          setInterviewHistory((prev) => [newHistItem, ...prev]);
        }
      }
      setLoading(false);
    }
  };

  const handleSelectHistoricalSession = async (sessionId: string) => {
    try {
      const fetched = await getInterviewSession(sessionId);
      setInterviewSession(fetched);
    } catch (err) {
      console.warn("Could not fetch interview session:", err);
    }
    setCurrentScreen("interview_simulator");
  };

  const handleGenerateBlueprint = async (projectId: string): Promise<ProjectBlueprint | null> => {
    try {
      const result = await apiGenerateProjectBlueprint(projectId);
      setActiveBlueprint(result);
      return result;
    } catch (err) {
      console.warn("API blueprint generation failed, falling back to local blueprint generator:", err);
      const proj = projectRecommendations?.projects.find((p) => p.id === projectId);
      if (proj) {
        const localBp = localGenerateProjectBlueprint(proj);
        setActiveBlueprint(localBp);
        return localBp;
      }
      return null;
    }
  };

  const handleRefreshProjectRecommendations = async () => {
    if (!job || !matrix) {
      setApiError("Please upload a resume and target job description before generating recommendations.");
      return;
    }
    setLoading(true);
    setApiError(null);
    try {
      const result = await getProjectRecommendations({
        job,
        matrix,
        gapReport: gapReport || undefined,
      });
      setProjectRecommendations(result);
      setLoading(false);
    } catch (err: any) {
      console.warn("API project recommendations failed, falling back to local engine:", err);
      const fallback = localGenerateProjectRecommendations({
        job,
        matrix,
        gapReport: gapReport || undefined,
      });
      setProjectRecommendations(fallback);
      setLoading(false);
    }
  };

  const handleConnectGithub = async (username: string, token?: string) => {
    if (!username || !username.trim()) {
      setApiError("Please specify a valid GitHub username.");
      return;
    }
    setLoading(true);
    setApiError(null);
    setGithubUsername(username);
    if (token !== undefined) {
      setGithubToken(token);
    }

    try {
      const report = await connectGithub({
        username,
        token: token || undefined,
        resume: resume || undefined,
        matrix: matrix || undefined,
      });
      setGithubReport(report);
      setAnalyzedRepositories(report.analyzedRepositories);
    } catch (err: any) {
      setApiError(err.message || "Failed to analyze GitHub repositories.");
    } finally {
      setLoading(false);
    }
  };

  // Smooth workspace transition screen while finalizing post-login session or restoring protected route
  const isFinalizingSignIn = Boolean(hasClerkKey && clerkLoaded && isSignedIn && !currentUser);
  if ((authLoading && (!isPublicScreen(currentScreen) || isSignedIn)) || isFinalizingSignIn) {
    return (
      <div
        className="min-h-screen bg-surface-subtle flex items-center justify-center p-4 sm:p-6"
        data-testid="workspace-auth-loading"
      >
        <div className="w-full max-w-lg bg-surface-canvas border border-border-subtle rounded-xl p-6 sm:p-8 shadow-popover space-y-6 animate-stage-enter">
          <div className="flex items-center justify-between gap-3">
            <SkillTwinLogo size="md" />
            <span className="text-xs font-mono text-brand-blue">Opening Dashboard</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-medium text-content-primary tracking-tight">
              Preparing your SkillTwin workspace
            </h1>
            <p className="text-sm text-content-secondary leading-relaxed">
              Verifying your signed-in session and loading your dashboard, resume status, and GitHub workspace.
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-1.5 w-full rounded-full skilltwin-loading-bar" />
            <div className="flex items-center justify-between text-xs font-mono text-content-muted">
              <span>Authenticating session</span>
              <span>Redirecting to /dashboard</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-border-subtle">
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle space-y-1.5">
              <div className="h-2.5 w-14 rounded-sm bg-surface-muted" />
              <div className="h-4 w-10 rounded-sm bg-surface-muted" />
            </div>
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle space-y-1.5">
              <div className="h-2.5 w-16 rounded-sm bg-surface-muted" />
              <div className="h-4 w-12 rounded-sm bg-surface-muted" />
            </div>
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle space-y-1.5">
              <div className="h-2.5 w-12 rounded-sm bg-surface-muted" />
              <div className="h-4 w-8 rounded-sm bg-surface-muted" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Standalone public & auth views
  if (currentScreen === "landing") {
    return (
      <LandingPage
        onEnterApp={() => handleNavigate(currentUser ? "dashboard" : "login")}
        onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
      />
    );
  }

  if (
    currentScreen === "privacy" ||
    currentScreen === "terms" ||
    currentScreen === "cookies" ||
    currentScreen === "ai_policy"
  ) {
    return (
      <PolicyPageView
        policy={currentScreen}
        onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
        onEnterApp={() => handleNavigate(currentUser ? "dashboard" : "login")}
      />
    );
  }

  if (currentScreen === "login") {
    return (
      <LoginView
        onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
      />
    );
  }

  if (currentScreen === "signup") {
    return (
      <SignupView
        onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
      />
    );
  }

  if (currentScreen === "public_twin") {
    return (
      <PublicTwinView
        username={publicUsername || currentUser?.username || "developer"}
        onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
        isOwner={Boolean(
          currentUser &&
            (currentUser.username?.toLowerCase() === publicUsername?.toLowerCase() ||
              currentUser.id === publicUsername)
        )}
      />
    );
  }

  // Shell for all authenticated application screens
  return (
    <Shell
      currentScreen={currentScreen}
      onNavigate={handleNavigate}
      activeRole={job?.title || currentUser?.profile?.targetRole || "Target Role Not Set"}
      hasResume={!!resume}
      hasJob={!!job}
      onReset={handleReset}
      onRefresh={() => void loadUserData(false)}
      isSyncing={backgroundSyncing}
      skillCount={matrix?.items.length || 0}
      criticalGapCount={gapReport?.summary.criticalGapCount || 0}
      candidateName={currentUser?.name || resume?.profile.name || "Developer Twin"}
      currentUser={currentUser}
      onLogout={handleLogout}
    >
      {currentScreen === "dashboard" && (
        <DashboardView
          currentUser={currentUser}
          resume={resume}
          matrix={matrix}
          job={job}
          gapReport={gapReport}
          readinessReport={readinessReport}
          githubUsername={githubUsername}
          githubContributions={githubContributions}
          onSaveGithubUsername={(uname) => setGithubUsername(uname)}
          onGithubContributionsLoaded={(data) => setGithubContributions(data)}
          isLoading={workspaceSyncing}
          isBackgroundSyncing={backgroundSyncing}
          onRefreshWorkspace={() => void loadUserData(false)}
          onNavigate={handleNavigate}
          onRefreshReadiness={handleEvaluateReadiness}
        />
      )}

      {currentScreen === "resume_upload" && (
        <ResumeUploadView
          currentResume={resume}
          onUploadFile={handleUploadResumeFile}
          onUploadText={handleUploadResumeText}
          onNavigate={handleNavigate}
          loading={loading}
          errorMessage={apiError}
          onClearError={() => setApiError(null)}
        />
      )}

      {currentScreen === "resume_view" && (
        <ResumeStructuredView resume={resume} onNavigate={handleNavigate} />
      )}

      {currentScreen === "skill_matrix" && (
        <SkillMatrixView
          matrix={matrix}
          onNavigate={handleNavigate}
        />
      )}

      {currentScreen === "jd_upload" && (
        <JobUploadView
          currentJob={job}
          onUploadFile={handleUploadJobFile}
          onUploadJob={handleUploadJobText}
          onNavigate={handleNavigate}
          loading={loading}
          errorMessage={apiError}
          onClearError={() => setApiError(null)}
          onRunGapAnalysis={handleRunGapAnalysis}
        />
      )}

      {currentScreen === "jd_analysis" && (
        <JobAnalysisView
          job={job}
          jobAnalysis={jobAnalysis}
          onNavigate={handleNavigate}
          onRunGapAnalysis={handleRunGapAnalysis}
        />
      )}

      {currentScreen === "gap_analysis" && (
        <GapAnalysisView
          report={gapReport}
          onNavigate={handleNavigate}
          onRecomputeGap={handleRunGapAnalysis}
          onRunOptimization={handleRunResumeOptimization}
          loading={loading}
        />
      )}

      {currentScreen === "resume_improvement" && (
        <ResumeOptimizerView
          optimization={optimization}
          resume={resume}
          onNavigate={handleNavigate}
          onRecomputeOptimization={handleRunResumeOptimization}
        />
      )}

      {currentScreen === "tailored_resume" && (
        <JobSpecificResumeView
          tailoredResume={tailoredResume}
          masterResume={resume}
          selectedJob={job}
          onNavigate={handleNavigate}
          onRecomputeTailoring={handleRunJobTailoring}
          onOpenInEditor={(draft) => {
            setEditedResumeDraft(draft);
            setSavedLatexState(null);
            handleNavigate("latex_studio");
          }}
        />
      )}

      {currentScreen === "interview_simulator" && (
        <InterviewSimulatorView
          session={interviewSession}
          history={interviewHistory}
          resume={resume}
          job={job}
          matrix={matrix}
          gapReport={gapReport}
          onStartNewInterview={handleStartNewInterview}
          onSubmitAnswer={handleSubmitInterviewAnswer}
          onSelectHistoricalSession={handleSelectHistoricalSession}
          onNavigate={handleNavigate}
          isLoading={loading}
        />
      )}

      {currentScreen === "project_recommendations" && (
        <ProjectRecommendationsView
          report={projectRecommendations}
          blueprint={activeBlueprint}
          job={job}
          matrix={matrix}
          gapReport={gapReport}
          onGenerateBlueprint={handleGenerateBlueprint}
          onRefreshRecommendations={handleRefreshProjectRecommendations}
          onNavigate={handleNavigate}
          isLoading={loading}
        />
      )}

      {currentScreen === "evidence" && (
        <EvidencePageView
          report={githubReport}
          repositories={analyzedRepositories}
          resume={resume}
          matrix={matrix}
          username={githubUsername}
          token={githubToken}
          onConnect={handleConnectGithub}
          onNavigate={handleNavigate}
          isLoading={loading}
        />
      )}

      {currentScreen === "latex_studio" && (
        <LatexStudioView
          resume={resume}
          tailoredResume={tailoredResume}
          job={job}
          editedDraft={editedResumeDraft}
          savedLatexState={savedLatexState}
          initialTexSource=""
          onDraftChange={(draft) => setEditedResumeDraft(draft)}
          onSaveLatexState={(state) => setSavedLatexState(state)}
          onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
        />
      )}

      {(currentScreen === "profile" || currentScreen === "settings") && (
        <ProfileView
          currentUser={currentUser}
          onUpdateUser={(updated) => setCurrentUser(updated)}
          onNavigate={(screen) => handleNavigate(screen as ActiveScreen)}
          onOpenClerkAccount={() => openUserProfile()}
        />
      )}
    </Shell>
  );
};

