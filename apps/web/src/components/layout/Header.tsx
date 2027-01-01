import React, { useEffect, useRef, useState } from "react";
import {
  RefreshCw,
  Menu,
  User,
  LogOut,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { Show, UserButton } from "@clerk/react";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";
import type { SafeUser } from "@skilltwin/contracts";
import type { ActiveScreen } from "../../types/navigation.js";

const SCREEN_TITLES: Partial<Record<ActiveScreen, string>> = {
  dashboard: "Dashboard",
  resume: "Resume",
  resume_upload: "Resume",
  resume_view: "Resume",
  skills: "Skills",
  skill_matrix: "Skills",
  jd_upload: "Job Analysis",
  jd_analysis: "Job Analysis",
  job_analysis: "Job Analysis",
  gap_analysis: "Gap Analysis",
  recommendations: "Recommendations",
  resume_improvement: "Recommendations",
  tailored_resume: "Tailored Resume",
  interview_simulator: "Interview Simulator",
  project_recommendations: "Recommended Projects",
  evidence: "Evidence",
  latex_studio: "LaTeX Studio",
  profile: "Profile",
  settings: "Settings",
};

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
  const dropdownRef = useRef<HTMLDivElement | null>(null);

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

  const pageTitle = SCREEN_TITLES[currentScreen] || "Workspace";

  const initials = (currentUser?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <header className="top-bar">
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border-subtle bg-surface-subtle text-content-primary hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] transition-[background-color,border-color,box-shadow] duration-200 shrink-0"
            aria-label="Toggle navigation menu"
            data-testid="mobile-menu-toggle-btn"
          >
            <Menu size={17} strokeWidth={1.5} />
          </button>
        )}

        <h1 className="text-[14px] font-semibold tracking-[-0.015em] text-content-primary truncate">
          {pageTitle}
        </h1>
      </div>

      {/* Unified Utility & Account Control Pill */}
      <div className="flex items-center shrink-0">
        <div className="inline-flex h-9 items-center gap-1 rounded-full border border-border-subtle bg-surface-subtle/90 p-1 shadow-[var(--shadow-sm)] ring-1 ring-inset ring-white/40 dark:ring-white/[0.04]">
          {onRefresh && (
            <>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isSyncing}
                aria-label="Refresh workspace data"
                data-testid="header-refresh-btn"
                className="h-7 w-7 inline-flex items-center justify-center rounded-full text-content-secondary hover:text-content-primary hover:bg-surface-canvas hover:shadow-[0_1px_2px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_1px_3px_rgba(0,0,0,0.45)] active:scale-[0.94] disabled:opacity-60 disabled:cursor-wait motion-reduce:transform-none transition-[background-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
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

          {/* Account Segment inside the unified capsule */}
          {hasClerkKey ? (
            <>
              <Show when="signed-in">
                <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
                <div className="h-7 w-7 inline-flex items-center justify-center rounded-full shrink-0">
                  <UserButton
                    appearance={{
                      elements: {
                        rootBox: "inline-flex items-center justify-center w-7 h-7",
                        userButtonTrigger:
                          "w-7 h-7 rounded-full p-0 inline-flex items-center justify-center ring-1 ring-border-subtle hover:ring-border-strong transition-[box-shadow,transform] duration-200 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40",
                        userButtonAvatarBox: "w-7 h-7 rounded-full",
                        avatarBox: "w-7 h-7 rounded-full",
                        avatarImage: "w-7 h-7 rounded-full object-cover",
                      },
                    }}
                  >
                    {onNavigate && (
                      <UserButton.MenuItems>
                        <UserButton.Action
                          label="Developer Profile & Public Twin"
                          labelIcon={<User size={14} strokeWidth={1.5} />}
                          onClick={() => onNavigate("profile")}
                        />
                      </UserButton.MenuItems>
                    )}
                  </UserButton>
                </div>
              </Show>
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
            </>
          ) : currentUser ? (
            <>
              <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle mx-0.5 shrink-0" />
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className="h-7 flex items-center gap-1.5 pl-0.5 pr-2 rounded-full bg-surface-canvas/70 hover:bg-surface-canvas ring-1 ring-border-subtle hover:ring-border-strong hover:shadow-[0_1px_2px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-[background-color,box-shadow] duration-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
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
                    className="absolute right-0 mt-2.5 w-60 bg-surface-canvas border border-border-subtle rounded-xl shadow-popover p-1.5 z-50 text-sm"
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
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-surface-subtle text-content-primary font-medium text-[13px] flex items-center gap-2 transition-colors"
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
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--color-gap-bg)] text-status-error font-medium text-[13px] flex items-center gap-2 transition-colors"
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
    </header>
  );
};
