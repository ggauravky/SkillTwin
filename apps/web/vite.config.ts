/// <reference types="vitest" />
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const isTest = mode === "test";
  const rootEnv = isTest
    ? {}
    : loadEnv(mode, path.resolve(__dirname, "../.."), ["VITE_", "CLERK_PUBLISHABLE_KEY"]);
  const webEnv = isTest
    ? {}
    : loadEnv(mode, __dirname, ["VITE_", "CLERK_PUBLISHABLE_KEY"]);

  const publishableKey =
    (webEnv.VITE_CLERK_PUBLISHABLE_KEY || "").trim() ||
    (rootEnv.VITE_CLERK_PUBLISHABLE_KEY || "").trim() ||
    (webEnv.CLERK_PUBLISHABLE_KEY || "").trim() ||
    (rootEnv.CLERK_PUBLISHABLE_KEY || "").trim();

  const apiUrl =
    (webEnv.VITE_API_URL || "").trim() ||
    (rootEnv.VITE_API_URL || "").trim();

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    define: {
      ...(!isTest && publishableKey && !(webEnv.VITE_CLERK_PUBLISHABLE_KEY || "").trim()
        ? { "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(publishableKey) }
        : {}),
      ...(!isTest && apiUrl && !(webEnv.VITE_API_URL || "").trim()
        ? { "import.meta.env.VITE_API_URL": JSON.stringify(apiUrl) }
        : {}),
    },
    test: {
      environment: "jsdom",
      globals: true,
    },
  };
});
