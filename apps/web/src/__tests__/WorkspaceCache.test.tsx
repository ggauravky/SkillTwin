import { describe, expect, it, beforeEach } from "vitest";
import {
  WORKSPACE_CACHE_KEY,
  loadWorkspaceSnapshot,
  saveWorkspaceSnapshot,
  clearWorkspaceSnapshot,
} from "../lib/workspaceCache.js";
import type { SafeUser } from "@skilltwin/contracts";

describe("Frontend Workspace Refresh Persistence Cache", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const sampleUser: SafeUser = {
    id: "usr-1",
    clerkId: "user_clerk_1",
    name: "Nikhil Agrahari",
    username: "nikhil",
    email: "nikhil@skilltwin.dev",
    emailVerified: true,
    avatarUrl: "",
    profile: {
      headline: "Full Stack Engineer",
      targetRole: "Senior Full Stack Engineer",
      bio: "",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("persists workspace snapshot across simulated page reloads and clears cleanly", () => {
    expect(loadWorkspaceSnapshot()).toBeNull();

    saveWorkspaceSnapshot({
      clerkId: "user_clerk_1",
      currentUser: sampleUser,
      resume: null,
      matrix: null,
      job: null,
      jobAnalysis: null,
      gapReport: null,
      optimization: null,
      tailoredResume: null,
      readinessReport: null,
      interviewSession: null,
      interviewHistory: [],
      projectRecommendations: null,
      activeBlueprint: null,
      githubReport: null,
      analyzedRepositories: [],
      githubUsername: "nikhilxagr",
    });

    const restored = loadWorkspaceSnapshot();
    expect(restored).not.toBeNull();
    expect(restored?.currentUser?.name).toBe("Nikhil Agrahari");
    expect(restored?.githubUsername).toBe("nikhilxagr");

    clearWorkspaceSnapshot();
    expect(loadWorkspaceSnapshot()).toBeNull();
    expect(window.localStorage.getItem(WORKSPACE_CACHE_KEY)).toBeNull();
  });

  it("discards corrupted snapshot payloads gracefully", () => {
    window.localStorage.setItem(WORKSPACE_CACHE_KEY, "{not-valid-json");
    expect(loadWorkspaceSnapshot()).toBeNull();
  });
});
