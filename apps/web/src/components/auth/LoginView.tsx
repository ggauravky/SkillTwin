import React from "react";
import { ArrowLeft, Terminal } from "lucide-react";
import { ClerkAuthPanel } from "./ClerkAuthPanel.js";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";

interface LoginViewProps {
  onNavigate: (screen: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNavigate }) => {
  const { publishableKey } = useClerkRuntime();
  const hasKey = Boolean(publishableKey);

  return (
    <div className="min-h-screen bg-surface-subtle flex flex-col" data-testid="clerk-login-view">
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
              onClick={() => onNavigate("signup")}
              className="px-3.5 py-1.5 rounded-md bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-medium transition-colors"
              data-testid="switch-to-signup-btn"
            >
              Create account
            </button>
          </div>
        </div>
      </header>

      {/* Centered Clerk Sign-In Card */}
      <main className="flex-1 flex flex-col justify-center px-4 py-10">
        <div className="max-w-md w-full mx-auto">
          <div className={hasKey ? "sr-only" : "text-center mb-5"}>
            <h1 className="text-2xl font-semibold tracking-tight text-content-primary">
              Sign in to SkillTwin
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              Access your developer career intelligence workspace
            </p>
          </div>

          <ClerkAuthPanel mode="sign-in" />
        </div>
      </main>
    </div>
  );
};
