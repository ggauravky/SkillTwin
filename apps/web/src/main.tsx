import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/react";
import { App } from "./App.js";
import "./styles/globals.css";

const PUBLISHABLE_KEY = ((import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY || "").trim();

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

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ClerkProvider
        publishableKey={PUBLISHABLE_KEY || undefined}
        appearance={clerkAppearance}
        signInFallbackRedirectUrl="/#/dashboard"
        signUpFallbackRedirectUrl="/#/dashboard"
        afterSignOutUrl="/#/"
      >
        <App />
      </ClerkProvider>
    </StrictMode>,
  );
}
