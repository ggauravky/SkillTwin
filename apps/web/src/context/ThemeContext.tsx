import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "skilltwin_theme";

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark" || stored === "light") return stored;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {
    // Ignore storage/matchMedia errors
  }
  return "light";
}

function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  root.style.colorScheme = mode;
  root.classList.toggle("dark", mode === "dark");

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", mode === "dark" ? "#141415" : "#2563EB");
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage restrictions
  }
}

const defaultContext: ThemeContextValue = {
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(defaultContext);

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const applyWithAnimation = useCallback(
    (next: ThemeMode, event?: React.MouseEvent<HTMLElement>) => {
      if (typeof window === "undefined" || typeof document === "undefined") {
        setThemeState(next);
        return;
      }

      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        applyThemeToDocument(next);
        setThemeState(next);
        return;
      }

      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      if (typeof docWithTransition.startViewTransition === "function") {
        const rect = event?.currentTarget?.getBoundingClientRect();
        const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 32;
        const y = rect ? rect.top + rect.height / 2 : 28;
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        const root = document.documentElement;
        root.style.setProperty("--theme-transition-x", `${x}px`);
        root.style.setProperty("--theme-transition-y", `${y}px`);
        root.style.setProperty("--theme-transition-r", `${endRadius}px`);

        docWithTransition.startViewTransition(() => {
          flushSync(() => {
            applyThemeToDocument(next);
            setThemeState(next);
          });
        });
        return;
      }

      // Smooth CSS color/surface crossfade fallback when View Transitions API is unavailable
      const root = document.documentElement;
      root.classList.add("theme-transitioning");
      applyThemeToDocument(next);
      setThemeState(next);
      window.setTimeout(() => {
        root.classList.remove("theme-transitioning");
      }, 580);
    },
    []
  );

  const setTheme = useCallback(
    (next: ThemeMode) => {
      applyWithAnimation(next);
    },
    [applyWithAnimation]
  );

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      applyWithAnimation(theme === "dark" ? "light" : "dark", event);
    },
    [theme, applyWithAnimation]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
