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

const RootWithClerk: React.FC = () => {
  const { publishableKey } = useClerkRuntime();

  return (
    <ClerkProvider
      publishableKey={publishableKey || undefined}
      appearance={clerkAppearance}
      signInFallbackRedirectUrl="/#/dashboard"
      signUpFallbackRedirectUrl="/#/dashboard"
      afterSignOutUrl="/#/"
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
