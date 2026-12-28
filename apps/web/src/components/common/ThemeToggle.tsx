import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext.js";

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = "" }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      data-testid="theme-toggle-btn"
      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-surface-canvas text-content-secondary hover:bg-surface-muted hover:text-content-primary hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 motion-reduce:transform-none focus:outline-none focus:ring-2 focus:ring-brand-blue/30 transition-[background-color,border-color,color,box-shadow,transform] duration-200 ${className}`}
    >
      <span className="sr-only">{isDark ? "Switch to light mode" : "Switch to dark mode"}</span>
      <Sun
        size={16}
        strokeWidth={1.5}
        aria-hidden="true"
        className={`absolute transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
          isDark ? "scale-100 rotate-0 opacity-100" : "scale-75 -rotate-45 opacity-0"
        }`}
      />
      <Moon
        size={16}
        strokeWidth={1.5}
        aria-hidden="true"
        className={`absolute transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
          isDark ? "scale-75 rotate-45 opacity-0" : "scale-100 rotate-0 opacity-100"
        }`}
      />
    </button>
  );
};
