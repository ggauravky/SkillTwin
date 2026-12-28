import React from "react";
import { SignUp } from "@clerk/react";
import { ArrowLeft, AlertCircle, Terminal } from "lucide-react";

interface SignupViewProps {
  onNavigate: (screen: string) => void;
}

const HAS_CLERK_KEY = Boolean(((import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY || "").trim());

export const SignupView: React.FC<SignupViewProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-surface-subtle flex flex-col justify-center px-4 py-10" data-testid="clerk-signup-view">
      <div className="max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => onNavigate("landing")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span>Back to Home</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-sm bg-brand-blue flex items-center justify-center text-white">
              <Terminal size={14} strokeWidth={1.5} />
            </div>
            <span className="text-sm font-semibold tracking-tight text-content-primary">
              Skill<span className="text-brand-blue">Twin</span>
            </span>
          </div>
        </div>

        <div className="text-center mb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-content-primary">
            Create your developer profile
          </h1>
          <p className="text-sm text-content-secondary mt-1">
            Verify claims with code evidence and generate ATS resumes
          </p>
        </div>

        {HAS_CLERK_KEY ? (
          <div className="flex justify-center">
            <SignUp
              routing="hash"
              signInUrl="#/login"
              fallbackRedirectUrl="#/dashboard"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "w-full shadow-sm border border-border-subtle rounded-lg",
                },
              }}
            />
          </div>
        ) : (
          <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3.5">
              <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-900">Clerk publishable key not configured</p>
                <p className="text-xs text-amber-700 mt-1">
                  Add <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</code> to your <code className="font-mono">.env</code> file and restart the dev server to enable sign-up.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 text-center text-sm text-content-secondary">
          <span>Already have an account? </span>
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="font-medium text-brand-blue hover:underline"
            data-testid="switch-to-login-btn"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
};
