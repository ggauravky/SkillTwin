import React from "react";
import { ArrowLeft } from "lucide-react";
import { SiteNavbar } from "../layout/SiteNavbar.js";
import { ClerkAuthPanel } from "./ClerkAuthPanel.js";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";

interface LoginViewProps {
  onNavigate: (screen: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNavigate }) => {
  const { publishableKey } = useClerkRuntime();
  const hasKey = Boolean(publishableKey);

  return (
    <div className="min-h-screen bg-surface-subtle flex flex-col" data-testid="clerk-login-view">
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
            onClick={() => onNavigate("signup")}
            className="h-8 px-4 rounded-full bg-content-primary text-surface-canvas text-xs font-medium hover:opacity-90 hover:-translate-y-px hover:shadow-[var(--shadow-btn-primary-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none transition-[opacity,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
            data-testid="switch-to-signup-btn"
          >
            Create account
          </button>
        }
      />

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
