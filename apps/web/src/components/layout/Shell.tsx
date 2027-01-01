import React, { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar.js";
import { Header } from "./Header.js";
import { LayoutDashboard, FileText, BarChart2, GitCompare, FileCode } from "lucide-react";
import type { SafeUser } from "@skilltwin/contracts";
import type { ActiveScreen } from "../../types/navigation.js";

interface ShellProps {
  currentScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  activeRole?: string;
  hasResume?: boolean;
  hasJob?: boolean;
  onReset?: () => void;
  onRefresh?: () => void;
  isSyncing?: boolean;
  skillCount: number;
  criticalGapCount: number;
  candidateName: string;
  currentUser?: SafeUser | null;
  onLogout?: () => void;
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({
  currentScreen,
  onNavigate,
  activeRole,
  hasResume,
  hasJob,
  onRefresh,
  isSyncing = false,
  skillCount,
  criticalGapCount,
  candidateName,
  currentUser,
  onLogout,
  children,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobileOpen || typeof window === "undefined") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileOpen]);

  const isNavActive = (
    target: "dashboard" | "resume" | "skills" | "job_analysis" | "gap_analysis" | "recommendations" | "tailored_resume" | "interview_simulator" | "project_recommendations" | "evidence" | "latex_studio"
  ) => {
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
      default:
        return false;
    }
  };

  return (
    <div className="app-shell flex flex-col md:flex-row min-h-screen bg-surface-subtle w-full max-w-full overflow-x-clip">
      <Sidebar
        currentScreen={currentScreen}
        onNavigate={onNavigate}
        skillCount={skillCount}
        criticalGapCount={criticalGapCount}
        candidateName={candidateName}
        userEmail={currentUser?.email}
        avatarUrl={currentUser?.avatarUrl}
        isMobileOpen={isMobileOpen}
        onMobileClose={() => setIsMobileOpen(false)}
      />
      {/* Mobile Drawer Backdrop with Smooth Fade */}
      <div
        className={`md:hidden fixed inset-0 bg-black/45 z-40 transition-opacity duration-200 ease-out ${
          isMobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
      />
      <div className="main-wrapper flex-1 flex flex-col min-w-0 w-full md:w-[calc(100%-256px)] pb-20 md:pb-0">
        <Header
          currentScreen={currentScreen}
          activeRole={activeRole}
          hasResume={hasResume}
          hasJob={hasJob}
          onRefresh={onRefresh}
          isSyncing={isSyncing}
          onToggleMobileMenu={() => setIsMobileOpen((prev) => !prev)}
          currentUser={currentUser}
          onLogout={onLogout}
          onNavigate={onNavigate}
        />
        <main className="content-container flex-1 p-3 sm:p-5 md:p-7 max-w-7xl w-full mx-auto box-border">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 bg-surface-canvas/95 backdrop-blur-sm border-t border-border-subtle z-40 px-2 py-1.5 grid grid-cols-5 gap-1 items-center shadow-popover"
      >
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-md text-xs font-medium min-w-0 transition-colors ${
            isNavActive("dashboard") ? "text-brand-blue bg-brand-light/60" : "text-content-secondary hover:text-content-primary"
          }`}
        >
          <LayoutDashboard size={16} strokeWidth={1.5} />
          <span className="truncate max-w-full">Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("resume_upload")}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-md text-xs font-medium min-w-0 transition-colors ${
            isNavActive("resume") ? "text-brand-blue bg-brand-light/60" : "text-content-secondary hover:text-content-primary"
          }`}
        >
          <FileText size={16} strokeWidth={1.5} />
          <span className="truncate max-w-full">Resume</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("skill_matrix")}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-md text-xs font-medium min-w-0 transition-colors ${
            isNavActive("skills") ? "text-brand-blue bg-brand-light/60" : "text-content-secondary hover:text-content-primary"
          }`}
        >
          <BarChart2 size={16} strokeWidth={1.5} />
          <span className="truncate max-w-full">Skills</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("gap_analysis")}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-md text-xs font-medium min-w-0 transition-colors ${
            isNavActive("gap_analysis") ? "text-brand-blue bg-brand-light/60" : "text-content-secondary hover:text-content-primary"
          }`}
        >
          <GitCompare size={16} strokeWidth={1.5} />
          <span className="truncate max-w-full">Gaps</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("latex_studio")}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-md text-xs font-medium min-w-0 transition-colors ${
            isNavActive("latex_studio") ? "text-brand-blue bg-brand-light/60" : "text-content-secondary hover:text-content-primary"
          }`}
        >
          <FileCode size={16} strokeWidth={1.5} />
          <span className="truncate max-w-full">Studio</span>
        </button>
      </nav>
    </div>
  );
};
