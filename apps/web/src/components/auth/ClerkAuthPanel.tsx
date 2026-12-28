import React, { useEffect, useState } from "react";
import { SignIn, SignUp, ClerkLoading, ClerkFailed, ClerkLoaded } from "@clerk/react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useClerkRuntime, type ClerkDiagnostics } from "../../context/ClerkRuntimeContext.js";

interface ClerkAuthPanelProps {
  mode: "sign-in" | "sign-up";
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ClerkWidgetErrorBoundary extends React.Component<
  { children: React.ReactNode; onRetry: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onRetry: () => void }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 shadow-sm space-y-3" data-testid="clerk-error-boundary">
          <div className="flex items-start gap-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md p-3.5">
            <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-red-600" />
            <div className="space-y-1 min-w-0">
              <p className="font-medium text-red-900">Clerk authentication widget error</p>
              <p className="text-xs text-red-700 font-mono break-words">
                {this.state.error.message || "Unexpected error while initializing Clerk."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              this.props.onRetry();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-content-primary bg-surface-subtle hover:bg-surface-muted border border-border-subtle px-3 py-1.5 rounded-md transition-colors"
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            <span>Retry</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const DiagnosticRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3 py-1 border-b border-border-subtle last:border-b-0 text-xs">
    <span className="text-content-muted shrink-0">{label}</span>
    <span className="font-mono text-content-primary truncate text-right">{value}</span>
  </div>
);

const DiagnosticsSummary: React.FC<{ diagnostics: ClerkDiagnostics }> = ({ diagnostics }) => (
  <div className="bg-surface-subtle border border-border-subtle rounded-md px-3 py-2">
    <DiagnosticRow
      label="Environment"
      value={diagnostics.isLocalhost ? "Local development" : diagnostics.isProdBuild ? "Production" : "Preview"}
    />
    <DiagnosticRow label="Origin" value={diagnostics.origin || "unknown"} />
    <DiagnosticRow label="Key mode" value={diagnostics.keyMode} />
    <DiagnosticRow label="Key source" value={diagnostics.configSource} />
    {diagnostics.fapiHost && <DiagnosticRow label="Clerk host" value={diagnostics.fapiHost} />}
    <DiagnosticRow label="API URL" value={diagnostics.apiBaseUrl} />
    {diagnostics.apiReachable !== null && (
      <DiagnosticRow
        label="API status"
        value={
          diagnostics.apiReachable
            ? diagnostics.apiConfigured
              ? "Reachable (Clerk secret configured)"
              : "Reachable (CLERK_SECRET_KEY unset)"
            : "Unreachable"
        }
      />
    )}
  </div>
);

export const ClerkAuthPanel: React.FC<ClerkAuthPanelProps> = ({ mode }) => {
  const { publishableKey, isResolvingKey, diagnostics, retryConfigFetch } = useClerkRuntime();
  const [loadTimedOut, setLoadTimedOut] = useState(false);

  useEffect(() => {
    setLoadTimedOut(false);
    if (!publishableKey) return;
    const timer = window.setTimeout(() => setLoadTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [publishableKey]);

  if (isResolvingKey) {
    return (
      <div className="bg-surface-canvas border border-border-subtle rounded-lg p-8 shadow-sm flex flex-col items-center gap-3 text-sm text-content-secondary">
        <RefreshCw size={20} strokeWidth={1.5} className="animate-spin text-brand-blue" />
        <span>Checking authentication configuration...</span>
      </div>
    );
  }

  if (!publishableKey || diagnostics.keyMode === "invalid") {
    const isInvalid = diagnostics.keyMode === "invalid";

    return (
      <div
        className="bg-surface-canvas border border-border-subtle rounded-lg p-5 shadow-sm space-y-4"
        data-testid="clerk-config-error"
      >
        <div className="flex items-start gap-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-md p-3.5">
          <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-amber-600" />
          <div className="space-y-1.5 min-w-0">
            <p className="font-medium">
              {isInvalid ? "Invalid Clerk publishable key format" : "Clerk publishable key not configured"}
            </p>
            {diagnostics.isLocalhost ? (
              <p className="text-xs text-amber-800 leading-relaxed">
                Add <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</code> to your root{" "}
                <code className="font-mono">.env</code> (or <code className="font-mono">apps/web/.env</code>) and restart{" "}
                <code className="font-mono">npm run dev</code>.
              </p>
            ) : (
              <div className="text-xs text-amber-800 leading-relaxed space-y-1.5">
                <p>
                  This deployed build does not have <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</code> baked in, and the runtime API fallback did not return a key.
                </p>
                <p>
                  1. Add <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</code> in{" "}
                  <strong>Vercel Project Settings &gt; Environment Variables</strong> (Production) and{" "}
                  <strong>Redeploy</strong> without build cache.
                </p>
                <p>
                  2. Also set <code className="font-mono">CLERK_PUBLISHABLE_KEY</code> and{" "}
                  <code className="font-mono">CLERK_SECRET_KEY</code> on your Render API service.
                </p>
              </div>
            )}
            {diagnostics.apiConfigError && (
              <p className="text-xs text-red-700 font-mono break-words pt-1">
                API check: {diagnostics.apiConfigError}
              </p>
            )}
          </div>
        </div>

        <DiagnosticsSummary diagnostics={diagnostics} />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={retryConfigFetch}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-content-primary bg-surface-subtle hover:bg-surface-muted border border-border-subtle px-3 py-1.5 rounded-md transition-colors"
            data-testid="retry-clerk-config-btn"
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            <span>Retry connection</span>
          </button>
        </div>
      </div>
    );
  }

  const isLiveOnLocalhost = diagnostics.keyMode === "production" && diagnostics.isLocalhost;
  const isLiveOnVercelDomain =
    diagnostics.keyMode === "production" && Boolean(diagnostics.fapiHost?.endsWith(".vercel.app"));

  return (
    <ClerkWidgetErrorBoundary onRetry={() => window.location.reload()}>
      <ClerkLoading>
        <div className="bg-surface-canvas border border-border-subtle rounded-lg p-6 shadow-sm space-y-4">
          <div className="flex flex-col items-center gap-2.5 text-sm text-content-secondary py-2">
            <RefreshCw size={20} strokeWidth={1.5} className="animate-spin text-brand-blue" />
            <span>Loading {mode === "sign-in" ? "sign-in" : "sign-up"}...</span>
          </div>
          {loadTimedOut && (
            <div className="space-y-3 pt-2 border-t border-border-subtle">
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3 leading-relaxed">
                Clerk is taking longer than expected to load from{" "}
                <code className="font-mono">{diagnostics.fapiHost || "Clerk Frontend API"}</code>. Check that the Clerk domain DNS is verified and not blocked by an extension.
              </p>
              <DiagnosticsSummary diagnostics={diagnostics} />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-content-primary bg-surface-subtle hover:bg-surface-muted border border-border-subtle px-3 py-1.5 rounded-md transition-colors"
                >
                  <RefreshCw size={14} strokeWidth={1.5} />
                  <span>Reload page</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </ClerkLoading>

      <ClerkFailed>
        <div className="bg-surface-canvas border border-border-subtle rounded-lg p-5 shadow-sm space-y-4" data-testid="clerk-load-failed">
          <div className="flex items-start gap-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md p-3.5">
            <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-red-600" />
            <div className="space-y-1.5 min-w-0">
              <p className="font-medium text-red-900">Unable to load Clerk {mode === "sign-in" ? "sign-in" : "sign-up"} widget</p>
              {isLiveOnLocalhost ? (
                <p className="text-xs text-red-700 leading-relaxed">
                  You are using a Production key (<code className="font-mono">pk_live_...</code>) on{" "}
                  <code className="font-mono">localhost</code>. Switch Clerk Dashboard to{" "}
                  <strong>Development</strong> and set <code className="font-mono">pk_test_...</code> /{" "}
                  <code className="font-mono">sk_test_...</code> in your local <code className="font-mono">.env</code>.
                </p>
              ) : isLiveOnVercelDomain ? (
                <p className="text-xs text-red-700 leading-relaxed">
                  Your Production key points to <code className="font-mono">{diagnostics.fapiHost}</code>, which is a{" "}
                  <code className="font-mono">.vercel.app</code> domain. Clerk Production requires a custom domain you control for DNS CNAME verification. Either connect a custom domain in Clerk Production, or use Clerk{" "}
                  <strong>Development</strong> keys (<code className="font-mono">pk_test_...</code>) while hosting on{" "}
                  <code className="font-mono">.vercel.app</code>.
                </p>
              ) : (
                <p className="text-xs text-red-700 leading-relaxed">
                  The Clerk script failed to load from{" "}
                  <code className="font-mono">{diagnostics.fapiHost || "Clerk Frontend API"}</code>. Verify your Clerk instance DNS, allowed origins, and publishable key in{" "}
                  <code className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</code>.
                </p>
              )}
            </div>
          </div>

          <DiagnosticsSummary diagnostics={diagnostics} />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-content-primary bg-surface-subtle hover:bg-surface-muted border border-border-subtle px-3 py-1.5 rounded-md transition-colors"
            >
              <RefreshCw size={14} strokeWidth={1.5} />
              <span>Reload widget</span>
            </button>
          </div>
        </div>
      </ClerkFailed>

      <ClerkLoaded>
        <div className="flex justify-center">
          {mode === "sign-in" ? (
            <SignIn
              routing="path"
              path="/login"
              signUpUrl="/signup"
              fallbackRedirectUrl="/#/dashboard"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "w-full shadow-sm border border-border-subtle rounded-lg",
                },
              }}
            />
          ) : (
            <SignUp
              routing="path"
              path="/signup"
              signInUrl="/login"
              fallbackRedirectUrl="/#/dashboard"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "w-full shadow-sm border border-border-subtle rounded-lg",
                },
              }}
            />
          )}
        </div>
      </ClerkLoaded>
    </ClerkWidgetErrorBoundary>
  );
};
