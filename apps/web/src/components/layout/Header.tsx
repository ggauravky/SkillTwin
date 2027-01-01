import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import {
  RefreshCw,
  Menu,
  User,
  LogOut,
  ChevronDown,
  ShieldCheck,
  LayoutDashboard,
  FileText,
  BarChart2,
  Briefcase,
  GitCompare,
  FileCheck2,
  Layers,
  MessageSquare,
  Code2,
  FileCode,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { Show } from "@clerk/react";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";
import type { SafeUser } from "@skilltwin/contracts";
import type { ActiveScreen } from "../../types/navigation.js";

const SCREEN_META: Partial<Record<ActiveScreen, { title: string; icon: LucideIcon }>> = {
  dashboard: { title: "Dashboard", icon: LayoutDashboard },
  resume: { title: "Resume", icon: FileText },
  resume_upload: { title: "Resume", icon: FileText },
  resume_view: { title: "Resume", icon: FileText },
  skills: { title: "Skills", icon: BarChart2 },
  skill_matrix: { title: "Skills", icon: BarChart2 },
  jd_upload: { title: "Job Analysis", icon: Briefcase },
  jd_analysis: { title: "Job Analysis", icon: Briefcase },
  job_analysis: { title: "Job Analysis", icon: Briefcase },
  gap_analysis: { title: "Gap Analysis", icon: GitCompare },
  recommendations: { title: "Recommendations", icon: FileCheck2 },
  resume_improvement: { title: "Recommendations", icon: FileCheck2 },
  tailored_resume: { title: "Tailored Resume", icon: Layers },
  interview_simulator: { title: "Interview Simulator", icon: MessageSquare },
  project_recommendations: { title: "Projects", icon: Code2 },
  evidence: { title: "Evidence", icon: ShieldCheck },
  latex_studio: { title: "LaTeX Studio", icon: FileCode },
  profile: { title: "Profile", icon: User },
  settings: { title: "Settings", icon: Settings },
};

const QUICK_JUMP_ITEMS: Array<{
  key: "dashboard" | "resume" | "gaps" | "studio";
  label: string;
  screen: ActiveScreen;
  icon: LucideIcon;
  matches: ActiveScreen[];
}> = [
  {
    key: "dashboard",
    label: "Dashboard",
    screen: "dashboard",
    icon: LayoutDashboard,
    matches: ["dashboard"],
  },
  {
    key: "resume",
    label: "Resume",
    screen: "resume_upload",
    icon: FileText,
    matches: ["resume", "resume_upload", "resume_view"],
  },
  {
    key: "gaps",
    label: "Gaps",
    screen: "gap_analysis",
    icon: GitCompare,
    matches: ["gap_analysis"],
  },
  {
    key: "studio",
    label: "Studio",
    screen: "latex_studio",
    icon: FileCode,
    matches: ["latex_studio"],
  },
];

interface HeaderProps {
  currentScreen?: ActiveScreen;
  activeRole?: string;
  hasResume?: boolean;
  hasJob?: boolean;
  onRefresh?: () => void;
  isSyncing?: boolean;
  onToggleMobileMenu?: () => void;
  currentUser?: SafeUser | null;
  onLogout?: () => void;
  onNavigate?: (screen: ActiveScreen) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreen = "dashboard",
  onRefresh,
  isSyncing = false,
  onToggleMobileMenu,
  currentUser,
  onLogout,
  onNavigate,
}) => {
  // When Clerk isn't configured (e.g. local/CI tests without keys), Header falls back to
  // an internal initials dropdown instead of Clerk's `<UserButton />`.
  const { publishableKey } = useClerkRuntime();
  const hasClerkKey = Boolean(publishableKey);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 10);
  });

  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const meta = SCREEN_META[currentScreen] || { title: "Workspace", icon: LayoutDashboard };
  const PageIcon = meta.icon;

  const initials = (currentUser?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <header className="top-bar">
      <div
        className={`pointer-events-auto w-full h-14 px-2.5 sm:px-3.5 rounded-full flex items-center justify-between gap-2 sm:gap-3 border transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] ${
          isScrolled
            ? "bg-surface-canvas/85 backdrop-blur-xl border-border-strong/70 shadow-[0_10px_28px_-10px_rgba(23,23,23,0.16),0_2px_4px_rgba(23,23,23,0.04)] dark:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.65),0_1px_2px_rgba(0,0,0,0.35)] ring-1 ring-inset ring-white/50 dark:ring-white/[0.06]"
            : "bg-surface-canvas/92 backdrop-blur-lg border-border-subtle shadow-[0_6px_20px_-8px_rgba(23,23,23,0.10),0_1px_2px_rgba(23,23,23,0.04)] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.52)] ring-1 ring-inset ring-white/40 dark:ring-white/[0.04]"
        }`}
      >
        {/* Left: Mobile Menu + Current Page Pill */}
        <div className="flex items-center gap-2 min-w-0">
          {onToggleMobileMenu && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-full border border-border-subtle bg-surface-subtle text-content-primary hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] transition-[background-color,border-color,box-shadow] duration-200 shrink-0"
              aria-label="Toggle navigation menu"
              data-testid="mobile-menu-toggle-btn"
            >
              <Menu size={17} strokeWidth={1.6} />
            </button>
          )}

          <div className="inline-flex h-9 items-center gap-2 pl-2 pr-3.5 rounded-full bg-surface-subtle border border-border-subtle/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] min-w-0">
            <span className="w-6 h-6 rounded-full bg-brand-light text-brand-blue inline-flex items-center justify-center shrink-0">
              <PageIcon size={13} strokeWidth={1.8} />
            </span>
            <h1 className="text-[13px] font-semibold tracking-[-0.015em] text-content-primary truncate">
              {meta.title}
            </h1>
          </div>
        </div>

        {/* Center: Quick-Jump Floating Pill Dock (fills dead middle space with useful shortcuts) */}
        {onNavigate && (
          <nav
            aria-label="Quick navigation"
            className="hidden lg:inline-flex h-9 items-center gap-0.5 rounded-full border border-border-subtle bg-surface-subtle/90 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.28)]"
          >
            {QUICK_JUMP_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.matches.includes(currentScreen);

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.screen)}
                  aria-current={active ? "page" : undefined}
                  className={`relative h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap transition-[color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 ${
                    active ? "text-content-primary" : "text-content-secondary hover:text-content-primary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="header-quick-pill"
                      aria-hidden="true"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: "tween", duration: 0.24, ease: [0.25, 1, 0.5, 1] }
                      }
                      className="absolute inset-0 rounded-full bg-surface-canvas border border-border-subtle shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                    />
                  )}
                  <Icon
                    size={13}
                    strokeWidth={active ? 1.85 : 1.55}
                    className={`relative z-10 ${active ? "text-brand-blue" : "text-content-muted"}`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Unified Utility Control Pill (Clerk account menu lives on Profile page) */}
        <div className="flex items-center shrink-0">
          <div className="inline-flex h-9 items-center gap-1 rounded-full border border-border-subtle bg-surface-subtle/95 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.28)]">
            {onRefresh && (
              <>
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isSyncing}
                  aria-label="Refresh workspace data"
                  data-testid="header-refresh-btn"
                  className="h-7 w-7 inline-flex items-center justify-center rounded-full text-content-secondary hover:text-content-primary hover:bg-surface-canvas hover:shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_1px_4px_rgba(0,0,0,0.48)] active:scale-[0.94] disabled:opacity-60 disabled:cursor-wait motion-reduce:transform-none transition-[background-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
                >
                  <RefreshCw
                    size={13.5}
                    strokeWidth={1.7}
                    className={isSyncing ? "animate-spin motion-reduce:animate-none" : ""}
                  />
                </button>
                <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
              </>
            )}

            <ThemeToggle size="sm" variant="embedded" />

            {/* Signed-out CTA (when Clerk active) or fallback menu when Clerk key is unset */}
            {hasClerkKey ? (
              <Show when="signed-out">
                {onNavigate && (
                  <>
                    <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
                    <button
                      type="button"
                      onClick={() => onNavigate("login")}
                      data-testid="header-login-btn"
                      className="h-7 px-3 inline-flex items-center justify-center rounded-full bg-content-primary text-surface-canvas text-xs font-medium hover:opacity-90 transition-opacity"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </Show>
            ) : currentUser ? (
              <>
                <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    className="h-7 flex items-center gap-1.5 pl-0.5 pr-2 rounded-full bg-surface-canvas/80 hover:bg-surface-canvas ring-1 ring-border-subtle hover:ring-border-strong hover:shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_1px_4px_rgba(0,0,0,0.45)] transition-[background-color,box-shadow] duration-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
                    data-testid="user-menu-btn"
                  >
                    <div className="w-6 h-6 rounded-full bg-surface-muted text-content-primary font-semibold text-[10.5px] flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <span className="text-[12.5px] font-medium text-content-primary max-w-[110px] truncate hidden sm:inline">
                      {currentUser.name}
                    </span>
                    <ChevronDown size={12} strokeWidth={1.6} className="text-content-muted shrink-0" />
                  </button>

                  {dropdownOpen && (
                    <div
                      className="absolute right-0 mt-2.5 w-60 bg-surface-canvas border border-border-subtle rounded-2xl shadow-popover p-1.5 z-50 text-sm"
                      data-testid="user-dropdown-menu"
                    >
                      <div className="px-2.5 py-2 border-b border-border-subtle mb-1">
                        <div className="font-medium text-content-primary text-[13px] truncate">{currentUser.name}</div>
                        <div className="text-xs text-content-muted truncate mt-0.5">{currentUser.email}</div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-status-success font-medium">
                          <ShieldCheck size={13} strokeWidth={1.5} />
                          <span>Verified Account</span>
                        </div>
                      </div>

                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            onNavigate("profile");
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-surface-subtle text-content-primary font-medium text-[13px] flex items-center gap-2 transition-colors"
                          data-testid="menu-profile-btn"
                        >
                          <User size={15} strokeWidth={1.5} className="text-content-muted" />
                          <span>Profile</span>
                        </button>
                      )}

                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            onLogout();
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--color-gap-bg)] text-status-error font-medium text-[13px] flex items-center gap-2 transition-colors"
                          data-testid="menu-logout-btn"
                        >
                          <LogOut size={15} strokeWidth={1.5} />
                          <span>Sign Out</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              onNavigate && (
                <>
                  <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
                  <button
                    type="button"
                    onClick={() => onNavigate("login")}
                    data-testid="header-login-btn"
                    className="h-7 px-3 inline-flex items-center justify-center rounded-full bg-content-primary text-surface-canvas text-xs font-medium hover:opacity-90 transition-opacity"
                  >
                    Sign In
                  </button>
                </>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
