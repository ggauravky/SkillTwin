export type ActiveScreen =
  | "landing"
  | "login"
  | "signup"
  | "profile"
  | "settings"
  | "dashboard"
  | "resume"
  | "resume_upload"
  | "resume_view"
  | "skills"
  | "skill_matrix"
  | "job_analysis"
  | "jd_upload"
  | "jd_analysis"
  | "gap_analysis"
  | "recommendations"
  | "resume_improvement"
  | "tailored_resume"
  | "interview_simulator"
  | "project_recommendations"
  | "evidence"
  | "latex_studio"
  | "public_twin"
  | "privacy"
  | "terms"
  | "cookies"
  | "ai_policy";

export interface NavigationItem {
  id: ActiveScreen;
  label: string;
  badge?: string;
  category: "core" | "analysis" | "intelligence";
}
