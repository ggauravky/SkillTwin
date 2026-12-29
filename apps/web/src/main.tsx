import React, { StrictMode, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/react";
import { App } from "./App.js";
import { ClerkRuntimeProvider, useClerkRuntime } from "./context/ClerkRuntimeContext.js";
import { ThemeProvider, useTheme } from "./context/ThemeContext.js";
import "./styles/globals.css";

// Syncs Clerk internal redirects (sign-in, OAuth callback, sign-out) with SkillTwin's
// History API router so URLs stay clean paths (`/dashboard`) without full page reloads.
function navigateApp(to: string, replace = false): void {
  if (typeof window === "undefined") return;
  try {
    const targetUrl = new URL(to, window.location.origin);
    if (targetUrl.origin !== window.location.origin) {
      window.location.assign(targetUrl.toString());
      return;
    }
    const nextPathAndHash = `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`;
    if (replace) {
      window.history.replaceState(null, "", nextPathAndHash);
    } else {
      window.history.pushState(null, "", nextPathAndHash);
    }
    window.dispatchEvent(new Event("skilltwin:navigate"));
  } catch {
    if (replace) {
      window.history.replaceState(null, "", to);
    } else {
      window.history.pushState(null, "", to);
    }
    window.dispatchEvent(new Event("skilltwin:navigate"));
  }
}

const RootWithClerk: React.FC = () => {
  const { publishableKey } = useClerkRuntime();
  const { isDark } = useTheme();

  const clerkAppearance = useMemo(
    () => ({
      variables: isDark
        ? {
            colorPrimary: "#3B82F6",
            colorBackground: "#19191B",
            colorText: "#EDEDED",
            colorTextSecondary: "#A1A1A6",
            colorInputBackground: "#232325",
            colorInputText: "#EDEDED",
            colorNeutral: "#EDEDED",
            borderRadius: "0.5rem",
            fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
          }
        : {
            colorPrimary: "#2563EB",
            colorBackground: "#FFFFFF",
            colorText: "#171717",
            colorTextSecondary: "#525252",
            colorInputBackground: "#FFFFFF",
            colorInputText: "#171717",
            colorNeutral: "#171717",
            borderRadius: "0.5rem",
            fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
          },
    }),
    [isDark]
  );

  return (
    <ClerkProvider
      publishableKey={publishableKey || undefined}
      appearance={clerkAppearance}
      signInUrl="/login"
      signUpUrl="/signup"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
      routerPush={(to) => navigateApp(to, false)}
      routerReplace={(to) => navigateApp(to, true)}
    >
      <App />
    </ClerkProvider>
  );
};

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ThemeProvider>
        <ClerkRuntimeProvider>
          <RootWithClerk />
        </ClerkRuntimeProvider>
      </ThemeProvider>
    </StrictMode>,
  );
}
