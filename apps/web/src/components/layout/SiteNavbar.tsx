import React, { useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";
import { ThemeToggle } from "../common/ThemeToggle.js";

export interface SiteNavbarProps {
  onLogoClick: () => void;
  logoSize?: "sm" | "md";
  maxWidthClass?: string;
  leftSlot?: React.ReactNode;
  centerSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  showScrollProgress?: boolean;
  showThemeToggle?: boolean;
  mobileMenuOpen?: boolean;
  mobileDrawer?: React.ReactNode;
  ariaLabel?: string;
}

/**
 * Shared floating glass navbar used across all public / parent pages
 * (Landing, Policies, Auth, Public Twin Dossier).
 * Features a whisper-thin viewport-top scroll progress hairline and a
 * refined frosted-glass surface transition with zero layout shift.
 */
export const SiteNavbar: React.FC<SiteNavbarProps> = ({
  onLogoClick,
  logoSize = "md",
  maxWidthClass = "max-w-6xl",
  leftSlot,
  centerSlot,
  rightSlot,
  showScrollProgress = true,
  showThemeToggle = true,
  mobileMenuOpen = false,
  mobileDrawer,
  ariaLabel = "Primary",
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 14);
  });

  return (
    <>
      {showScrollProgress && (
        <motion.div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[1.5px] z-50 origin-left pointer-events-none bg-gradient-to-r from-brand-blue/30 via-brand-blue to-brand-blue/75 transition-opacity duration-300"
          style={{ scaleX: smoothProgress, opacity: isScrolled ? 1 : 0 }}
        />
      )}

      <header className="sticky top-0 z-40 px-3 sm:px-6 h-[72px] flex items-center pointer-events-none">
        <nav
          aria-label={ariaLabel}
          className={`pointer-events-auto relative ${maxWidthClass} w-full mx-auto h-14 px-3.5 sm:px-5 rounded-2xl flex items-center justify-between gap-3 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
            isScrolled
              ? "bg-surface-canvas/80 backdrop-blur-xl border border-border-strong/65 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.12),0_1px_2px_rgba(23,23,23,0.04)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6),0_1px_2px_rgba(0,0,0,0.3)] ring-1 ring-inset ring-white/60 dark:ring-white/[0.06]"
              : "bg-surface-canvas/95 backdrop-blur-md border border-border-subtle shadow-[var(--shadow-sm)] ring-1 ring-inset ring-white/40 dark:ring-white/[0.03]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={onLogoClick}
              className="inline-flex items-center rounded-lg py-1 px-1.5 -ml-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:opacity-90 active:scale-[0.98]"
              aria-label="SkillTwin home"
            >
              <SkillTwinLogo size={logoSize} />
            </button>
            {leftSlot}
          </div>

          {centerSlot && (
            <div className="hidden md:flex items-center justify-center min-w-0">
              {centerSlot}
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {showThemeToggle && <ThemeToggle />}
            {rightSlot}
          </div>
        </nav>

        <AnimatePresence initial={false}>
          {mobileMenuOpen && mobileDrawer && (
            <motion.div
              id="site-mobile-menu"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.25, 1, 0.5, 1] }}
              className="pointer-events-auto md:hidden absolute top-[70px] left-3 right-3 rounded-2xl border border-border-strong/70 bg-surface-canvas/95 backdrop-blur-xl shadow-[var(--shadow-lg)] ring-1 ring-inset ring-white/50 dark:ring-white/[0.06] overflow-hidden"
            >
              {mobileDrawer}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
