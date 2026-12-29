import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../api/client.js";

export interface ClerkDiagnostics {
  keyMode: "production" | "development" | "invalid" | "missing";
  fapiHost: string | null;
  origin: string;
  hostname: string;
  isLocalhost: boolean;
  isVercelHost: boolean;
  isProdBuild: boolean;
  apiBaseUrl: string;
  apiReachable: boolean | null;
  apiConfigured: boolean | null;
  apiConfigError: string | null;
  configSource: "build-env" | "api-fallback" | "none";
}

export interface ClerkRuntimeState {
  publishableKey: string;
  isResolvingKey: boolean;
  diagnostics: ClerkDiagnostics;
  retryConfigFetch: () => void;
}

const BUILD_PUBLISHABLE_KEY = ((import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY || "").trim();
const IS_TEST_MODE = (import.meta as any).env?.MODE === "test";
const IS_PROD_BUILD = Boolean((import.meta as any).env?.PROD);

// Clerk publishable keys encode the Frontend API hostname after the second underscore;
// decoding it lets Login/Signup views flag dev-vs-prod domain mismatches clearly.
export function decodeClerkFapiHost(publishableKey: string): string | null {
  if (!publishableKey) return null;
  const parts = publishableKey.split("_");
  const encoded = parts[2] || "";
  if (!encoded) return null;
  try {
    const decoded =
      typeof atob === "function"
        ? atob(encoded)
        : Buffer.from(encoded, "base64").toString("utf8");
    const clean = decoded.replace(/\$+$/, "").trim();
    return clean || null;
  } catch {
    return null;
  }
}

export function getClerkKeyMode(publishableKey: string): ClerkDiagnostics["keyMode"] {
  if (!publishableKey) return "missing";
  if (publishableKey.startsWith("pk_live_")) return "production";
  if (publishableKey.startsWith("pk_test_")) return "development";
  return "invalid";
}

function getHostDetails() {
  if (typeof window === "undefined") {
    return {
      origin: "",
      hostname: "",
      isLocalhost: false,
      isVercelHost: false,
    };
  }
  const hostname = window.location.hostname || "";
  return {
    origin: window.location.origin || "",
    hostname,
    isLocalhost: hostname === "localhost" || hostname === "127.0.0.1",
    isVercelHost: hostname.endsWith(".vercel.app"),
  };
}

function buildInitialDiagnostics(pk: string): ClerkDiagnostics {
  const host = getHostDetails();
  return {
    keyMode: getClerkKeyMode(pk),
    fapiHost: decodeClerkFapiHost(pk),
    origin: host.origin,
    hostname: host.hostname,
    isLocalhost: host.isLocalhost,
    isVercelHost: host.isVercelHost,
    isProdBuild: IS_PROD_BUILD,
    apiBaseUrl: API_BASE_URL,
    apiReachable: null,
    apiConfigured: null,
    apiConfigError: null,
    configSource: pk ? "build-env" : "none",
  };
}

const defaultState: ClerkRuntimeState = {
  publishableKey: BUILD_PUBLISHABLE_KEY,
  isResolvingKey: false,
  diagnostics: buildInitialDiagnostics(BUILD_PUBLISHABLE_KEY),
  retryConfigFetch: () => {},
};

const ClerkRuntimeContext = createContext<ClerkRuntimeState>(defaultState);

export function useClerkRuntime(): ClerkRuntimeState {
  return useContext(ClerkRuntimeContext);
}

export const ClerkRuntimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [publishableKey, setPublishableKey] = useState<string>(BUILD_PUBLISHABLE_KEY);
  const [isResolvingKey, setIsResolvingKey] = useState<boolean>(
    !BUILD_PUBLISHABLE_KEY && !IS_TEST_MODE && typeof window !== "undefined"
  );
  const [diagnostics, setDiagnostics] = useState<ClerkDiagnostics>(() =>
    buildInitialDiagnostics(BUILD_PUBLISHABLE_KEY)
  );
  const [fetchNonce, setFetchNonce] = useState(0);

  const retryConfigFetch = useCallback(() => {
    setFetchNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (IS_TEST_MODE || typeof window === "undefined") {
      return;
    }

    // If build-time key is missing, try runtime fallback from the SkillTwin API
    if (BUILD_PUBLISHABLE_KEY) {
      setIsResolvingKey(false);
      return;
    }

    let cancelled = false;
    setIsResolvingKey(true);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);

    fetch(`${API_BASE_URL}/api/v1/auth/config`, {
      method: "GET",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`API returned HTTP ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;

        const remotePk = typeof data.publishableKey === "string" ? data.publishableKey.trim() : "";
        const effectivePk = remotePk || "";

        if (effectivePk) {
          setPublishableKey(effectivePk);
        }

        const host = getHostDetails();
        setDiagnostics({
          keyMode: getClerkKeyMode(effectivePk),
          fapiHost: decodeClerkFapiHost(effectivePk),
          origin: host.origin,
          hostname: host.hostname,
          isLocalhost: host.isLocalhost,
          isVercelHost: host.isVercelHost,
          isProdBuild: IS_PROD_BUILD,
          apiBaseUrl: API_BASE_URL,
          apiReachable: true,
          apiConfigured: Boolean(data.apiConfigured),
          apiConfigError: effectivePk
            ? null
            : "Backend responded, but CLERK_PUBLISHABLE_KEY is empty on the API server.",
          configSource: effectivePk ? "api-fallback" : "none",
        });
      })
      .catch((err: any) => {
        if (cancelled) return;
        const host = getHostDetails();
        const errMsg =
          err?.name === "AbortError"
            ? `Timed out reaching API (${API_BASE_URL}/api/v1/auth/config). Render cold start or network block.`
            : err?.message || `Unable to reach ${API_BASE_URL}/api/v1/auth/config`;

        setDiagnostics({
          keyMode: "missing",
          fapiHost: null,
          origin: host.origin,
          hostname: host.hostname,
          isLocalhost: host.isLocalhost,
          isVercelHost: host.isVercelHost,
          isProdBuild: IS_PROD_BUILD,
          apiBaseUrl: API_BASE_URL,
          apiReachable: false,
          apiConfigured: null,
          apiConfigError: errMsg,
          configSource: "none",
        });
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) {
          setIsResolvingKey(false);
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [fetchNonce]);

  return (
    <ClerkRuntimeContext.Provider
      value={{
        publishableKey,
        isResolvingKey,
        diagnostics,
        retryConfigFetch,
      }}
    >
      {children}
    </ClerkRuntimeContext.Provider>
  );
};
