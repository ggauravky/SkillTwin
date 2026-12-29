import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import { app } from "../../../app.js";
import { githubEvidenceRepository } from "../github.repository.js";
import { githubService } from "../github.service.js";
import type { AnalyzedRepository } from "@skilltwin/contracts";

describe("Phase 11: GitHub Evidence API Integration", () => {
  const testRepos: AnalyzedRepository[] = [
    {
      id: "1",
      name: "devpulse",
      fullName: "testuser/devpulse",
      htmlUrl: "https://github.com/testuser/devpulse",
      description: "DevPulse Service",
      primaryLanguage: "TypeScript",
      languages: [{ name: "TypeScript", bytes: 10000, percentage: 100 }],
      topics: ["docker", "react"],
      isFork: false,
      defaultBranch: "main",
      starsCount: 5,
      forksCount: 1,
      openIssuesCount: 0,
      updatedAt: new Date().toISOString(),
      pushedAt: new Date().toISOString(),
      activityLevel: "Active",
      structure: { hasSrc: true, hasTests: false, hasDocs: false, keyDirectories: ["src"] },
      dependencies: [],
      testing: { detected: false, frameworks: [], testDirectories: [], testFileCount: 0 },
      docker: { detected: true, hasDockerfile: true, hasDockerCompose: false, files: ["Dockerfile"] },
      deployment: { detected: false, platforms: [], configFiles: [] },
      detectedTechnologies: ["Docker", "TypeScript", "React"],
    },
    {
      id: "2",
      name: "cloudcart",
      fullName: "testuser/cloudcart",
      htmlUrl: "https://github.com/testuser/cloudcart",
      description: "CloudCart app",
      primaryLanguage: "JavaScript",
      languages: [{ name: "JavaScript", bytes: 8000, percentage: 100 }],
      topics: ["nodejs"],
      isFork: false,
      defaultBranch: "main",
      starsCount: 2,
      forksCount: 0,
      openIssuesCount: 0,
      updatedAt: new Date().toISOString(),
      pushedAt: new Date().toISOString(),
      activityLevel: "Active",
      structure: { hasSrc: true, hasTests: false, hasDocs: false, keyDirectories: ["src"] },
      dependencies: [],
      testing: { detected: false, frameworks: [], testDirectories: [], testFileCount: 0 },
      docker: { detected: false, hasDockerfile: false, hasDockerCompose: false, files: [] },
      deployment: { detected: false, platforms: [], configFiles: [] },
      detectedTechnologies: ["Node.js", "JavaScript"],
    },
  ];

  beforeEach(() => {
    githubEvidenceRepository.clear();
    vi.spyOn(githubService, "fetchRepositories").mockResolvedValue(testRepos);
  });

  const mockResume = {
    id: "res-test-candidate",
    fileName: "Candidate_Resume.pdf",
    fileType: "pdf" as const,
    fileSizeBytes: 120000,
    rawText: "Candidate | Docker, AWS, React, Node.js, TypeScript",
    profile: {
      name: "Test Candidate",
      githubUrl: "https://github.com/testuser",
    },
    skillsClaimed: ["React", "Node.js", "Docker", "AWS", "Testing"],
    projects: [
      {
        name: "DevPulse",
        technologies: ["React", "Node.js", "Docker"],
        bullets: ["Built with Docker"],
      },
    ],
    experience: [],
    education: [],
    certifications: [],
    achievements: [],
    parsedAt: new Date().toISOString(),
  };

  it("GET /api/v1/github/status returns valid status object", async () => {
    const res = await request(app).get("/api/v1/github/status");
    expect(res.status).toBe(200);
    expect(res.body.mode).toBe("demo");
    expect(typeof res.body.connected).toBe("boolean");
  });

  it("POST /api/v1/github/sync returns repository signals and analysis", async () => {
    const res = await request(app).post("/api/v1/github/sync").send({
      username: "testuser",
      resume: mockResume,
    });

    expect(res.status).toBe(200);
    expect(res.body.repositoriesAnalyzed).toBeGreaterThanOrEqual(1);
    expect(res.body.evidence).toBeDefined();
    expect(res.body.report).toBeDefined();
  });

  it("POST /api/v1/github/connect connects via authorized API flow and compares against resume", async () => {
    const res = await request(app).post("/api/v1/github/connect").send({
      username: "testuser",
      resume: mockResume,
    });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");

    const report = res.body.data;
    expect(report.username).toBe("testuser");
    expect(report.analyzedRepositories.length).toBeGreaterThanOrEqual(2);

    // Docker verification
    const dockerComp = report.comparisons.find((c: any) => c.canonicalName === "Docker");
    expect(dockerComp).toBeDefined();
    expect(dockerComp.resumeEvidence).toBe(true);
    expect(dockerComp.githubEvidence).toBe(true);
    expect(dockerComp.status).toBe("VERIFIED");
    expect(dockerComp.confidence).toBe("Moderate");
    expect(dockerComp.projectEvidence).toBe("Moderate");

    // AWS discrepancy check
    const awsComp = report.comparisons.find((c: any) => c.canonicalName === "AWS");
    expect(awsComp).toBeDefined();
    expect(awsComp.status).toBe("DISCREPANCY");
    expect(awsComp.discrepancyMessage).toBe(
      "AWS is listed on your resume, but current connected evidence does not demonstrate it."
    );

    expect(report.discrepancies.length).toBeGreaterThanOrEqual(1);
  });

  it("GET /api/v1/github/report/latest returns latest report", async () => {
    await request(app).post("/api/v1/github/connect").send({
      username: "testuser",
      resume: mockResume,
    });

    const res = await request(app).get("/api/v1/github/report/latest");
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe("testuser");
  });

  it("GET /api/v1/github/repositories returns analyzed repositories list", async () => {
    await request(app).post("/api/v1/github/connect").send({
      username: "testuser",
      resume: mockResume,
    });

    const res = await request(app).get("/api/v1/github/repositories");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("GET /api/v1/github/contributions returns 400 when username is omitted", async () => {
    const res = await request(app).get("/api/v1/github/contributions");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("MISSING_USERNAME");
  });

  it("GET /api/v1/github/contributions returns 52-week contribution days & commits", async () => {
    const todayIso = new Date().toISOString();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes("https://github.com/users/") || url.includes("github-contributions-api")) {
        return new Response("not html", { status: 404 });
      }
      if (url.includes("/users/octodev/repos")) {
        return new Response(
          JSON.stringify([{ name: "skilltwin-demo", full_name: "octodev/skilltwin-demo", fork: false, language: "TypeScript" }]),
          { status: 200 }
        );
      }
      if (url.includes("/users/octodev/events/public")) {
        return new Response(
          JSON.stringify([
            {
              type: "PushEvent",
              created_at: todayIso,
              repo: { name: "octodev/skilltwin-demo" },
              payload: { commits: [{ sha: "abc1234567", message: "feat: build dashboard heatmap" }] },
            },
          ]),
          { status: 200 }
        );
      }
      if (url.includes("/repos/octodev/skilltwin-demo/commits")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          login: "octodev",
          name: "Octo Dev",
          bio: "Systems Engineer",
          avatar_url: "https://avatars.githubusercontent.com/u/1",
          html_url: "https://github.com/octodev",
          public_repos: 12,
          followers: 42,
        }),
        { status: 200 }
      );
    });

    try {
      const res = await request(app).get("/api/v1/github/contributions?username=octodev");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("success");
      expect(res.body.data.username).toBe("octodev");
      expect(res.body.data.days.length).toBe(364);
      expect(res.body.data.totalCommitsShown).toBeGreaterThanOrEqual(1);
      expect(res.body.data.recentCommits[0].message).toContain("build dashboard heatmap");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("GET /api/v1/github/contributions parses free full-year public GitHub calendar & real streak", async () => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const cells: string[] = [];
    const tooltips: string[] = [];

    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const count = offset < 5 ? 4 : 1;
      const level = offset < 5 ? 3 : 1;
      const id = `contribution-day-component-${offset}`;
      cells.push(`<td id="${id}" data-date="${iso}" data-level="${level}" class="ContributionCalendar-day"></td>`);
      tooltips.push(`<tool-tip for="${id}">${count} contributions on ${iso}</tool-tip>`);
    }

    const fakeCalendarHtml = `
      <div><h2>1,646 contributions in the last year</h2></div>
      <table><tbody><tr>${cells.join("")}</tr></tbody></table>
      ${tooltips.join("")}
    `;

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes("github.com/users/streakdev/contributions?from=")) {
        // Return 5 preceding consecutive days to confirm multi-year streak extension works cleanly
        const priorCells: string[] = [];
        const priorTips: string[] = [];
        for (let offset = 34; offset >= 30; offset--) {
          const d = new Date(today);
          d.setUTCDate(today.getUTCDate() - offset);
          const iso = d.toISOString().slice(0, 10);
          const id = `prior-${offset}`;
          priorCells.push(`<td id="${id}" data-date="${iso}" data-level="2" class="ContributionCalendar-day"></td>`);
          priorTips.push(`<tool-tip for="${id}">2 contributions on ${iso}</tool-tip>`);
        }
        return new Response(`<table><tbody><tr>${priorCells.join("")}</tr></tbody></table>${priorTips.join("")}`, {
          status: 200,
        });
      }
      if (url.includes("github.com/users/streakdev/contributions")) {
        return new Response(fakeCalendarHtml, { status: 200 });
      }
      if (url.includes("/users/streakdev/repos")) {
        return new Response(
          JSON.stringify([{ language: "TypeScript", fork: false, name: "app", full_name: "streakdev/app", owner: { login: "streakdev" } }]),
          { status: 200 }
        );
      }
      if (url.includes("/users/streakdev/events/public")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.includes("/repos/streakdev/app/commits")) {
        return new Response(
          JSON.stringify([
            {
              sha: "9988776655",
              html_url: "https://github.com/streakdev/app/commit/9988776655",
              author: { login: "streakdev" },
              commit: { message: "feat: add multi-year streak calendar", author: { date: new Date().toISOString() } },
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          login: "streakdev",
          name: "Streak Dev",
          avatar_url: "https://avatars.githubusercontent.com/u/2",
          html_url: "https://github.com/streakdev",
          public_repos: 18,
          followers: 10,
        }),
        { status: 200 }
      );
    });

    try {
      const res = await request(app).get("/api/v1/github/contributions?username=streakdev");
      expect(res.status).toBe(200);
      expect(res.body.data.username).toBe("streakdev");
      expect(res.body.data.totalCommitsShown).toBe(1646);
      expect(res.body.data.currentStreak).toBe(35);
      expect(res.body.data.longestStreak).toBe(35);
      expect(res.body.data.recentCommits[0].message).toContain("multi-year streak calendar");
      expect(res.body.data.sourceNote).toContain("GitHub profile calendar");
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
