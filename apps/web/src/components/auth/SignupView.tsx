import React from "react";
import { ArrowLeft } from "lucide-react";
import { SiteNavbar } from "../layout/SiteNavbar.js";
import { ClerkAuthPanel } from "./ClerkAuthPanel.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";

interface SignupViewProps {
  onNavigate: (screen: string) => void;
}

export const SignupView: React.FC<SignupViewProps> = ({ onNavigate }) => {
  const { publishableKey } = useClerkRuntime();
  const hasKey = Boolean(publishableKey);

  return (
    <div className="min-h-screen bg-surface-subtle flex flex-col" data-testid="clerk-signup-view">
      {/* Shared Floating Glass Navbar */}
      <SiteNavbar
        onLogoClick={() => onNavigate("landing")}
        logoSize="sm"
        showScrollProgress={false}
        leftSlot={
          <button
            type="button"
            onClick={() => onNavigate("landing")}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Back to Home</span>
          </button>
        }
        rightSlot={
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="h-8 px-4 rounded-full border border-border-subtle bg-surface-canvas text-content-primary text-xs font-medium hover:bg-surface-muted hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none transition-[background-color,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
            data-testid="switch-to-login-btn"
          >
            Sign in
          </button>
        }
      />

      {/* Centered Clerk Sign-Up Card */}
      <main className="flex-1 flex flex-col justify-center px-4 py-10">
        <div className="max-w-md w-full mx-auto">
          <div className={hasKey ? "sr-only" : "text-center mb-5"}>
            <h1 className="text-2xl font-semibold tracking-tight text-content-primary">
              Create your developer profile
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              Verify claims with code evidence and generate ATS resumes
            </p>
          </div>

          <ClerkAuthPanel mode="sign-up" />
        </div>
      </main>
    </div>
  );
};
