import React from "react";
import { SignUp, ClerkLoading, ClerkFailed, ClerkLoaded } from "@clerk/react";
import { ArrowLeft, AlertCircle, RefreshCw, Terminal } from "lucide-react";

interface SignupViewProps {
  onNavigate: (screen: string) => void;
}

const PUBLISHABLE_KEY = ((import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY || "").trim();
const HAS_CLERK_KEY = Boolean(PUBLISHABLE_KEY);
const IS_LIVE_KEY_ON_LOCALHOST =
  PUBLISHABLE_KEY.startsWith("pk_live_") &&
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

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
          <>
            <ClerkLoading>
              <div className="bg-surface-canvas border border-border-subtle rounded-lg p-8 shadow-sm flex flex-col items-center gap-3 text-sm text-content-secondary">
                <RefreshCw size={20} strokeWidth={1.5} className="animate-spin text-brand-blue" />
                <span>Loading Clerk sign-up...</span>
              </div>
            </ClerkLoading>

            <ClerkFailed>
              <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 shadow-sm space-y-3">
                <div className="flex items-start gap-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md p-3.5">
                  <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-red-600" />
                  <div className="space-y-1">
                    <p className="font-medium text-red-900">Unable to load Clerk sign-up widget</p>
                    {IS_LIVE_KEY_ON_LOCALHOST ? (
                      <p className="text-xs text-red-700 leading-relaxed">
                        You are using a Production key (<code className="font-mono">pk_live_...</code>) on{" "}
                        <code className="font-mono">localhost</code>. Switch your Clerk Dashboard to{" "}
                        <strong>Development</strong> and paste your{" "}
                        <code className="font-mono">pk_test_...</code> / <code className="font-mono">sk_test_...</code> keys into{" "}
                        <code className="font-mono">.env</code>, then restart <code className="font-mono">npm run dev</code>.
                      </p>
                    ) : (
                      <p className="text-xs text-red-700 leading-relaxed">
                        ClerkJS failed to load from your publishable key domain. Verify your{" "}
                        <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</code> matches your active Clerk Development/Production domain DNS and check browser network logs.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </ClerkFailed>

            <ClerkLoaded>
              <div className="flex justify-center">
                <SignUp
                  routing="hash"
                  signInUrl="/#/login"
                  fallbackRedirectUrl="/#/dashboard"
                  appearance={{
                    elements: {
                      rootBox: "w-full",
                      card: "w-full shadow-sm border border-border-subtle rounded-lg",
                    },
                  }}
                />
              </div>
            </ClerkLoaded>
          </>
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
