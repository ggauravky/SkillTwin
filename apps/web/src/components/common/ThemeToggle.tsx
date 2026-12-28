import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "../../context/ThemeContext.js";

interface ThemeToggleProps {
  className?: string;
}

/**
 * Tactile Eclipse Pill Switch — replaces the standard Sun/Moon icon button.
 * Slides smoothly between light (solid daylight orb) and dark (monochrome eclipse ring)
 * synchronized with the page's View Transitions theme reveal.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = "" }) => {
  const { isDark, toggleTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      data-testid="theme-toggle-btn"
      className={`group relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full border border-border-subtle bg-surface-muted p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)] hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 active:scale-[0.97] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 transition-[background-color,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] ${className}`}
    >
      <span className="sr-only">{isDark ? "Switch to light mode" : "Switch to dark mode"}</span>

      {/* Subtle ambient track detent markers */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-content-muted/40 transition-opacity duration-500 ${
          isDark ? "opacity-100" : "opacity-0"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-content-muted/40 transition-opacity duration-500 ${
          isDark ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Bouncy sliding puck housing the morphing Eclipse orb */}
      <motion.span
        aria-hidden="true"
        animate={{ x: isDark ? 26 : 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 300, damping: 34, mass: 0.8 }
        }
        className="relative flex h-6 w-6 items-center justify-center rounded-full bg-surface-canvas border border-border-subtle shadow-[0_1px_3px_rgba(0,0,0,0.14)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.55)]"
      >
        {/* Outer celestial disc */}
        <motion.span
          animate={{
            scale: isDark ? 1 : 0.92,
            rotate: isDark ? -24 : 0,
          }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.52, ease: [0.4, 0, 0.2, 1] }
          }
          className="relative block h-3.5 w-3.5 overflow-hidden rounded-full bg-content-primary"
        >
          {/* Eclipse inner shadow mask gliding across to carve the night state */}
          <motion.span
            animate={{
              x: isDark ? 4.5 : -14,
              y: isDark ? -3.5 : -10,
              opacity: isDark ? 1 : 0,
            }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.52, ease: [0.4, 0, 0.2, 1] }
            }
            className="absolute inset-0 rounded-full bg-surface-canvas"
          />
        </motion.span>
      </motion.span>
    </button>
  );
};
