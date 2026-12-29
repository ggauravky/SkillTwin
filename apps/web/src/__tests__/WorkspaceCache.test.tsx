import { describe, expect, it, beforeEach } from "vitest";
import {
  WORKSPACE_CACHE_KEY,
  GITHUB_CONTRIB_CACHE_KEY,
  loadWorkspaceSnapshot,
  saveWorkspaceSnapshot,
  loadGithubContribCache,
  saveGithubContribCache,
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

  it("caches GitHub contribution summary per username and clears with workspace reset", () => {
    saveGithubContribCache({
      username: "nikhilxagr",
      avatarUrl: null,
      profileUrl: "https://github.com/nikhilxagr",
      name: "Nikhil Agrahari",
      bio: null,
      publicRepos: 40,
      followers: 141,
      totalCommitsShown: 1646,
      activeDaysCount: 367,
      currentStreak: 367,
      longestStreak: 367,
      topLanguages: [{ name: "TypeScript", count: 6, percentage: 35 }],
      days: [{ date: "2026-12-29", count: 5, level: 2 }],
      recentCommits: [],
      sourceNote: "Full-year contributions from GitHub profile calendar",
    });

    const cached = loadGithubContribCache("@nikhilxagr");
    expect(cached).not.toBeNull();
    expect(cached?.isFresh).toBe(true);
    expect(cached?.summary.totalCommitsShown).toBe(1646);

    clearWorkspaceSnapshot();
    expect(window.localStorage.getItem(GITHUB_CONTRIB_CACHE_KEY)).toBeNull();
    expect(loadGithubContribCache("nikhilxagr")).toBeNull();
  });
});
