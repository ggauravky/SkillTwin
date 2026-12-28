import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/react";
import { App } from "./App.js";
import { ClerkRuntimeProvider, useClerkRuntime } from "./context/ClerkRuntimeContext.js";
import "./styles/globals.css";

const clerkAppearance = {
  variables: {
    colorPrimary: "#2563EB",
    colorBackground: "#FFFFFF",
    colorText: "#0F172A",
    colorTextSecondary: "#475569",
    colorInputBackground: "#FFFFFF",
    colorInputText: "#0F172A",
    borderRadius: "0.5rem",
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
  },
};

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

  return (
    <ClerkProvider
      publishableKey={publishableKey || undefined}
      appearance={clerkAppearance}
      signInUrl="/login"
      signUpUrl="/signup"
      signInFallbackRedirectUrl="/#/dashboard"
      signUpFallbackRedirectUrl="/#/dashboard"
      afterSignOutUrl="/#/"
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
      <ClerkRuntimeProvider>
        <RootWithClerk />
      </ClerkRuntimeProvider>
    </StrictMode>,
  );
}
