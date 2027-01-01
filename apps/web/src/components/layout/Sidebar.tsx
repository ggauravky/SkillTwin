import React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  LayoutDashboard,
  FileText,
  BarChart2,
  Briefcase,
  GitCompare,
  FileCheck2,
  ShieldCheck,
  Layers,
  MessageSquare,
  Code2,
  FileCode,
  ChevronRight,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ActiveScreen } from "../../types/navigation.js";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";

interface SidebarProps {
  currentScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  skillCount: number;
  criticalGapCount: number;
  candidateName: string;
  userEmail?: string;
  avatarUrl?: string;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

type NavGroupKey =
  | "dashboard"
  | "resume"
  | "skills"
  | "job_analysis"
  | "gap_analysis"
  | "recommendations"
  | "evidence"
  | "tailored_resume"
  | "latex_studio"
  | "interview_simulator"
  | "project_recommendations";

interface NavItemDef {
  key: NavGroupKey;
  label: string;
  screen: ActiveScreen;
  testId: string;
  icon: LucideIcon;
}

const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: "Core",
    items: [
      { key: "dashboard", label: "Dashboard", screen: "dashboard", testId: "nav-dashboard", icon: LayoutDashboard },
      { key: "resume", label: "Resume", screen: "resume_upload", testId: "nav-resume", icon: FileText },
      { key: "skills", label: "Skills", screen: "skill_matrix", testId: "nav-matrix", icon: BarChart2 },
    ],
  },
  {
    title: "Analyze",
    items: [
      { key: "job_analysis", label: "Job Analysis", screen: "jd_analysis", testId: "nav-jd-analysis", icon: Briefcase },
      { key: "gap_analysis", label: "Gap Analysis", screen: "gap_analysis", testId: "nav-gap-analysis", icon: GitCompare },
      { key: "recommendations", label: "Recommendations", screen: "resume_improvement", testId: "nav-resume-optimizer", icon: FileCheck2 },
      { key: "evidence", label: "Evidence", screen: "evidence", testId: "nav-evidence", icon: ShieldCheck },
    ],
  },
  {
    title: "Build",
    items: [
      { key: "tailored_resume", label: "Tailored Resume", screen: "tailored_resume", testId: "nav-tailored-resume", icon: Layers },
      { key: "latex_studio", label: "LaTeX Studio", screen: "latex_studio", testId: "nav-latex-studio", icon: FileCode },
      { key: "interview_simulator", label: "Interview Simulator", screen: "interview_simulator", testId: "nav-interview-simulator", icon: MessageSquare },
      { key: "project_recommendations", label: "Recommended Projects", screen: "project_recommendations", testId: "nav-project-recommendations", icon: Code2 },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentScreen,
  onNavigate,
  skillCount,
  criticalGapCount,
  candidateName,
  userEmail,
  avatarUrl,
  isMobileOpen = false,
  onMobileClose,
}) => {
  const shouldReduceMotion = useReducedMotion();

  // Group route aliases together (e.g. `jd_upload` and `jd_analysis`) so sidebar
  // items stay highlighted seamlessly as the user steps through a sub-workflow.
  const isScreenActive = (target: NavGroupKey | "profile") => {
    switch (target) {
      case "dashboard":
        return currentScreen === "dashboard";
      case "resume":
        return currentScreen === "resume" || currentScreen === "resume_upload" || currentScreen === "resume_view";
      case "skills":
        return currentScreen === "skills" || currentScreen === "skill_matrix";
      case "job_analysis":
        return currentScreen === "job_analysis" || currentScreen === "jd_analysis" || currentScreen === "jd_upload";
      case "gap_analysis":
        return currentScreen === "gap_analysis";
      case "recommendations":
        return currentScreen === "recommendations" || currentScreen === "resume_improvement";
      case "tailored_resume":
        return currentScreen === "tailored_resume";
      case "interview_simulator":
        return currentScreen === "interview_simulator";
      case "project_recommendations":
        return currentScreen === "project_recommendations";
      case "evidence":
        return currentScreen === "evidence";
      case "latex_studio":
        return currentScreen === "latex_studio";
      case "profile":
        return currentScreen === "profile" || currentScreen === "settings";
      default:
        return false;
    }
  };

  const handleNavClick = (screen: ActiveScreen) => {
    onNavigate(screen);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  const initials =
    candidateName
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase() || "ME";

  const isProfileActive = isScreenActive("profile");

  return (
    <aside
      aria-label="Primary Sidebar"
      className={`sidebar ${isMobileOpen ? "sidebar-open" : ""}`}
    >
      <div className="sidebar-header">
        <button
          type="button"
          className="brand-title cursor-pointer bg-transparent border-0 p-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 rounded-lg"
          onClick={() => handleNavClick("dashboard")}
        >
          <SkillTwinLogo size="md" />
        </button>

        {onMobileClose && (
          <button
            type="button"
            onClick={onMobileClose}
            className="p-1.5 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-subtle md:hidden transition-colors"
            aria-label="Close Navigation"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        )}
      </div>

      <nav aria-label="Workspace Navigation" className="overflow-y-auto flex-1 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="nav-section-label">{group.title}</div>
            <div className="nav-list">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isScreenActive(item.key);

                return (
                  <React.Fragment key={item.key}>
                    <button
                      type="button"
                      data-testid={item.testId}
                      aria-current={active ? "page" : undefined}
                      className={`nav-button ${active ? "active" : ""}`}
                      onClick={() => handleNavClick(item.screen)}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active-rail"
                          aria-hidden="true"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { type: "tween", duration: 0.24, ease: [0.25, 1, 0.5, 1] }
                          }
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-brand-blue"
                        />
                      )}

                      <span className="nav-icon">
                        <Icon size={15} strokeWidth={active ? 1.8 : 1.5} />
                      </span>
                      <span className="nav-label">{item.label}</span>

                      {item.key === "skills" && skillCount > 0 && (
                        <span className="nav-badge tabular-nums">{skillCount}</span>
                      )}
                      {item.key === "gap_analysis" && criticalGapCount > 0 && (
                        <span className="nav-badge nav-badge-gap tabular-nums">
                          {criticalGapCount}
                        </span>
                      )}
                      {item.key === "latex_studio" && (
                        <span className="nav-badge nav-badge-brand">ATS</span>
                      )}
                    </button>

                    {/* Preserve hidden legacy shortcut for automated flows */}
                    {item.key === "job_analysis" && (
                      <button
                        type="button"
                        data-testid="nav-jd-upload"
                        className="hidden"
                        aria-hidden="true"
                        tabIndex={-1}
                        onClick={() => handleNavClick("jd_upload")}
                      >
                        Upload Job Description
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className={`active-profile-card w-full text-left cursor-pointer ${
            isProfileActive ? "active" : ""
          }`}
          onClick={() => handleNavClick("profile")}
          aria-current={isProfileActive ? "page" : undefined}
          data-testid="footer-profile-btn"
        >
          <div className="avatar-badge">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={candidateName || "Profile"}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-content-primary truncate leading-tight">
              {candidateName || "Developer Profile"}
            </div>
            <div className="text-[11.5px] text-content-muted truncate mt-0.5 leading-tight">
              {userEmail || "Account & settings"}
            </div>
          </div>
          <ChevronRight
            size={15}
            strokeWidth={1.6}
            className="profile-chevron text-content-muted shrink-0"
            aria-hidden="true"
          />
        </button>
      </div>
    </aside>
  );
};
