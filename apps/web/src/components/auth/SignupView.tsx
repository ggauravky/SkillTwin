import React from "react";
import { ArrowLeft, Terminal } from "lucide-react";
import { ClerkAuthPanel } from "./ClerkAuthPanel.js";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";

interface SignupViewProps {
  onNavigate: (screen: string) => void;
}

export const SignupView: React.FC<SignupViewProps> = ({ onNavigate }) => {
  const { publishableKey } = useClerkRuntime();
  const hasKey = Boolean(publishableKey);

  return (
    <div className="min-h-screen bg-surface-subtle flex flex-col" data-testid="clerk-signup-view">
      {/* Quiet Top Bar */}
      <header className="border-b border-border-subtle bg-surface-canvas">
        <div className="max-w-6xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("landing")}
              className="flex items-center gap-2 text-content-primary hover:opacity-80 transition-opacity"
            >
              <div className="w-7 h-7 rounded-sm bg-brand-blue flex items-center justify-center text-white">
                <Terminal size={15} strokeWidth={1.5} />
              </div>
              <span className="text-base font-semibold tracking-tight">
                Skill<span className="text-brand-blue">Twin</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("landing")}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>Back to Home</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="px-3.5 py-1.5 rounded-md border border-border-subtle bg-surface-canvas hover:bg-surface-subtle text-content-primary text-xs font-medium transition-colors"
              data-testid="switch-to-login-btn"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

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
