import {
  compareGithubEvidence,
  type AnalyzedRepository,
  type GithubEvidenceReport,
  type ResumeExtraction,
  type SkillMatrix,
} from "@skilltwin/contracts";
import { githubEvidenceRepository } from "./github.repository.js";
import { cacheService } from "../cache/redis-cache.service.js";

export interface GitHubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubRecentCommit {
  sha: string;
  repo: string;
  message: string;
  date: string;
  url: string;
}

export interface GitHubContributionSummary {
  username: string;
  avatarUrl: string | null;
  profileUrl: string;
  name: string | null;
  bio: string | null;
  publicRepos: number;
  followers: number;
  totalCommitsShown: number;
  activeDaysCount: number;
  currentStreak: number;
  longestStreak: number;
  topLanguages: Array<{ name: string; count: number; percentage: number }>;
  days: GitHubContributionDay[];
  recentCommits: GitHubRecentCommit[];
  sourceNote: string;
}

export class GithubService {
  /**
   * Fetches repositories using authorized GitHub REST API access (strictly no scraping).
   * Returns empty array if unauthorized, offline, or username not found.
   */
  async fetchRepositories(username: string, token?: string): Promise<AnalyzedRepository[]> {
    if (!username || !username.trim()) {
      return [];
    }

    try {
      const headers: Record<string, string> = {
        "User-Agent": "SkillTwin-Verification-Engine/1.0",
        Accept: "application/vnd.github.v3+json",
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username.trim())}/repos?sort=updated&per_page=15`, {
        headers,
      });

      if (!response.ok) {
        return [];
      }

      const rawRepos = (await response.json()) as any[];
      if (!Array.isArray(rawRepos) || rawRepos.length === 0) {
        return [];
      }

      // Transform official GitHub REST API objects into AnalyzedRepository format
      const analyzed: AnalyzedRepository[] = rawRepos.map((r) => {
        const detectedTechnologies: string[] = [];
        if (r.language) {
          detectedTechnologies.push(r.language);
        }
        if (Array.isArray(r.topics)) {
          detectedTechnologies.push(...r.topics);
        }

        const isDocker = detectedTechnologies.some((t) => t.toLowerCase().includes("docker"));

        return {
          id: String(r.id),
          name: r.name,
          fullName: r.full_name || `${username}/${r.name}`,
          htmlUrl: r.html_url || `https://github.com/${username}/${r.name}`,
          description: r.description || "Public repository",
          primaryLanguage: r.language || (detectedTechnologies[0] ?? null),
          languages: r.language ? [{ name: r.language, bytes: 10000, percentage: 100 }] : [],
          topics: Array.isArray(r.topics) ? r.topics : [],
          isFork: !!r.fork,
          defaultBranch: r.default_branch || "main",
          starsCount: r.stargazers_count ?? 0,
          forksCount: r.forks_count ?? 0,
          openIssuesCount: r.open_issues_count ?? 0,
          updatedAt: r.updated_at || new Date().toISOString(),
          pushedAt: r.pushed_at || new Date().toISOString(),
          activityLevel: "Active",
          structure: {
            hasSrc: true,
            hasTests: false,
            hasDocs: false,
            keyDirectories: ["src"],
          },
          dependencies: [],
          testing: {
            detected: false,
            frameworks: [],
            testDirectories: [],
            testFileCount: 0,
          },
          docker: {
            detected: isDocker,
            hasDockerfile: isDocker,
            hasDockerCompose: false,
            files: isDocker ? ["Dockerfile"] : [],
          },
          deployment: {
            detected: false,
            platforms: [],
            configFiles: [],
          },
          detectedTechnologies,
        };
      });

      return analyzed;
    } catch {
      return [];
    }
  }

  /**
   * Compares GitHub repositories against Resume claims and saves report.
   */
  async connectAndAnalyze(params: {
    username: string;
    token?: string;
    resume?: ResumeExtraction | null;
    matrix?: SkillMatrix | null;
  }): Promise<GithubEvidenceReport> {
    const repositories = await this.fetchRepositories(params.username, params.token);

    const report = compareGithubEvidence({
      username: params.username,
      repositories,
      resume: params.resume,
      matrix: params.matrix,
    });

    githubEvidenceRepository.saveReport(report);
    return report;
  }

  /**
   * Builds a 52-week GitHub-style commit contribution calendar + recent commit feed
   * strictly from official GitHub REST / GraphQL APIs with Redis/in-memory caching.
   */
  async fetchContributionActivity(
    rawUsername: string,
    token?: string
  ): Promise<GitHubContributionSummary> {
    const clean = rawUsername.trim().replace(/^@+/, "");
    if (!clean) {
      throw new Error("A valid GitHub username is required.");
    }

    const cacheKey = `github:contrib:${clean.toLowerCase()}:${token ? "auth" : "public"}`;
    if (!token) {
      const cached = await cacheService.getJson<GitHubContributionSummary>(cacheKey);
      if (cached) return cached;
    }

    const headers: Record<string, string> = {
      "User-Agent": "SkillTwin-Verification-Engine/1.0",
      Accept: "application/vnd.github.v3+json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const profileRes = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
      headers,
    });

    if (profileRes.status === 404) {
      throw new Error(`GitHub user '@${clean}' was not found.`);
    }
    if (profileRes.status === 403 || profileRes.status === 429) {
      throw new Error(
        "GitHub public API rate limit reached. Wait a moment or supply a personal access token in Evidence Verification."
      );
    }
    if (!profileRes.ok) {
      throw new Error(`Failed to load GitHub profile (@${clean}): HTTP ${profileRes.status}`);
    }

    const profile = (await profileRes.json()) as any;
    const dayCounts = new Map<string, number>();
    const commitMap = new Map<string, GitHubRecentCommit>();

    // Build 52-week window ending on today's Saturday (standard GitHub calendar alignment)
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const endSaturday = new Date(today);
    endSaturday.setUTCDate(endSaturday.getUTCDate() + (6 - endSaturday.getUTCDay()));
    const totalDays = 52 * 7;
    const startDate = new Date(endSaturday);
    startDate.setUTCDate(startDate.getUTCDate() - (totalDays - 1));

    const toDateKey = (isoOrDate: string | Date): string => {
      const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
      if (Number.isNaN(d.getTime())) return "";
      return d.toISOString().slice(0, 10);
    };

    const incrementDay = (dateKey: string, delta = 1) => {
      if (!dateKey) return;
      dayCounts.set(dateKey, (dayCounts.get(dateKey) || 0) + delta);
    };

    // Fetch public repos for language distribution + recent commit history
    const [reposRes, eventsRes] = await Promise.all([
      fetch(
        `https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=pushed&per_page=20`,
        { headers }
      ),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(clean)}/events/public?per_page=100`,
        { headers }
      ),
    ]);

    const repos = reposRes.ok ? ((await reposRes.json()) as any[]) : [];
    const events = eventsRes.ok ? ((await eventsRes.json()) as any[]) : [];

    const languageCounts = new Map<string, number>();
    for (const r of Array.isArray(repos) ? repos : []) {
      if (r.language) {
        languageCounts.set(r.language, (languageCounts.get(r.language) || 0) + 1);
      }
    }

    // Extract recent public PushEvent commits (last ~90 days)
    for (const ev of Array.isArray(events) ? events : []) {
      if (ev.type === "PushEvent" && Array.isArray(ev.payload?.commits)) {
        const repoName = ev.repo?.name || clean;
        const dateKey = toDateKey(ev.created_at);
        for (const c of ev.payload.commits) {
          const sha = String(c.sha || "").slice(0, 7);
          if (!sha || commitMap.has(c.sha)) continue;
          incrementDay(dateKey, 1);
          commitMap.set(c.sha, {
            sha,
            repo: repoName,
            message: String(c.message || "Commit").split("\n")[0],
            date: ev.created_at || new Date().toISOString(),
            url: `https://github.com/${repoName}/commit/${c.sha}`,
          });
        }
      }
    }

    // Also inspect recent commits from top 5 non-fork recently pushed repos for fuller history
    const activeRepos = (Array.isArray(repos) ? repos : [])
      .filter((r) => !r.fork)
      .slice(0, 5);

    const repoCommitResults = await Promise.allSettled(
      activeRepos.map(async (repo) => {
        const fullName = repo.full_name || `${clean}/${repo.name}`;
        const sinceIso = startDate.toISOString();
        const res = await fetch(
          `https://api.github.com/repos/${fullName}/commits?author=${encodeURIComponent(clean)}&since=${encodeURIComponent(sinceIso)}&per_page=100`,
          { headers }
        );
        if (!res.ok) return { fullName, commits: [] as any[] };
        const commits = (await res.json()) as any[];
        return { fullName, commits: Array.isArray(commits) ? commits : [] };
      })
    );

    for (const result of repoCommitResults) {
      if (result.status !== "fulfilled") continue;
      const { fullName, commits } = result.value;
      for (const c of commits) {
        const shaFull = String(c.sha || "");
        const sha = shaFull.slice(0, 7);
        const commitDate = c.commit?.author?.date || c.commit?.committer?.date || "";
        const dateKey = toDateKey(commitDate);
        if (!shaFull || commitMap.has(shaFull)) continue;
        incrementDay(dateKey, 1);
        commitMap.set(shaFull, {
          sha,
          repo: fullName,
          message: String(c.commit?.message || "Commit").split("\n")[0],
          date: commitDate || new Date().toISOString(),
          url: c.html_url || `https://github.com/${fullName}/commit/${shaFull}`,
        });
      }
    }

    // If token was provided, enrich exact full-year calendar via GitHub GraphQL API
    let usedGraphqlCalendar = false;
    if (token) {
      try {
        const gqlRes = await fetch("https://api.github.com/graphql", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: `query($login: String!) {
              user(login: $login) {
                contributionsCollection {
                  contributionCalendar {
                    weeks {
                      contributionDays {
                        date
                        contributionCount
                      }
                    }
                  }
                }
              }
            }`,
            variables: { login: clean },
          }),
        });
        if (gqlRes.ok) {
          const gqlJson = (await gqlRes.json()) as any;
          const weeks = gqlJson?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
          if (Array.isArray(weeks) && weeks.length > 0) {
            usedGraphqlCalendar = true;
            dayCounts.clear();
            for (const week of weeks) {
              for (const day of week.contributionDays || []) {
                if (day.date) {
                  dayCounts.set(day.date, Number(day.contributionCount || 0));
                }
              }
            }
          }
        }
      } catch {
        // Keep REST activity data
      }
    }

    // Assemble ordered 52-week grid
    const days: GitHubContributionDay[] = [];
    let maxDayCount = 0;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      const count = d <= today ? dayCounts.get(key) || 0 : 0;
      if (count > maxDayCount) maxDayCount = count;
      days.push({ date: key, count, level: 0 });
    }

    let totalCommitsShown = 0;
    let activeDaysCount = 0;
    let longestStreak = 0;
    let runningStreak = 0;

    for (const day of days) {
      totalCommitsShown += day.count;
      if (day.count > 0) {
        activeDaysCount++;
        runningStreak++;
        if (runningStreak > longestStreak) longestStreak = runningStreak;
      } else {
        runningStreak = 0;
      }

      if (day.count === 0) {
        day.level = 0;
      } else if (maxDayCount <= 2) {
        day.level = day.count >= 2 ? 4 : 2;
      } else {
        const ratio = day.count / maxDayCount;
        day.level = ratio >= 0.75 ? 4 : ratio >= 0.5 ? 3 : ratio >= 0.25 ? 2 : 1;
      }
    }

    // Compute current streak ending today or yesterday
    let currentStreak = 0;
    const todayKey = today.toISOString().slice(0, 10);
    const todayIndex = days.findIndex((d) => d.date === todayKey);
    if (todayIndex >= 0) {
      let idx = days[todayIndex].count > 0 ? todayIndex : todayIndex - 1;
      while (idx >= 0 && days[idx].count > 0) {
        currentStreak++;
        idx--;
      }
    }

    const totalLangRepos = Array.from(languageCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const topLanguages = Array.from(languageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / totalLangRepos) * 100),
      }));

    const recentCommits = Array.from(commitMap.values())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);

    const summary: GitHubContributionSummary = {
      username: profile.login || clean,
      avatarUrl: profile.avatar_url || null,
      profileUrl: profile.html_url || `https://github.com/${clean}`,
      name: profile.name || null,
      bio: profile.bio || null,
      publicRepos: Number(profile.public_repos || 0),
      followers: Number(profile.followers || 0),
      totalCommitsShown,
      activeDaysCount,
      currentStreak,
      longestStreak,
      topLanguages,
      days,
      recentCommits,
      sourceNote: usedGraphqlCalendar
        ? "Full-year contribution calendar via GitHub GraphQL API"
        : "Public commits across recent events & top repositories via GitHub REST API",
    };

    if (!token) {
      await cacheService.setJson(cacheKey, summary, 900);
    }
    return summary;
  }

  /**
   * Retrieves the most recent GitHub evidence report.
   */
  getLatestReport(): GithubEvidenceReport | null {
    return githubEvidenceRepository.getLatestReport();
  }

  /**
   * Retrieves current connection status.
   */
  getStatus() {
    const report = githubEvidenceRepository.getLatestReport();
    return {
      connected: report !== null,
      username: report?.username || githubEvidenceRepository.getConnectedUsername() || null,
      repositoriesCount: report?.totalRepositories || 0,
      mode: "authorized_api",
      message: report
        ? `Connected to GitHub as ${report.username}. ${report.totalRepositories} repositories analyzed.`
        : "No active GitHub connection. Connect your GitHub account to verify code evidence.",
    };
  }
}

export const githubService = new GithubService();
