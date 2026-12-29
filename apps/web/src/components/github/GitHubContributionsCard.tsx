import React, { useEffect, useMemo, useState } from "react";
import {
  GitBranch,
  GitCommitHorizontal,
  ExternalLink,
  RefreshCw,
  Search,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import {
  getGithubContributions,
  type GitHubContributionDay,
  type GitHubContributionSummary,
} from "../../api/client.js";
import {
  loadGithubContribCache,
  saveGithubContribCache,
} from "../../lib/workspaceCache.js";

interface GitHubContributionsCardProps {
  initialUsername?: string;
  initialSummary?: GitHubContributionSummary | null;
  onUsernameSaved?: (username: string) => void;
  onSummaryLoaded?: (summary: GitHubContributionSummary) => void;
  onOpenEvidence?: () => void;
}

const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getSquareColorClass(level: GitHubContributionDay["level"]): string {
  switch (level) {
    case 1:
      return "bg-[#9be9a8] dark:bg-[#0e4429]";
    case 2:
      return "bg-[#40c463] dark:bg-[#006d32]";
    case 3:
      return "bg-[#30a14e] dark:bg-[#26a641]";
    case 4:
      return "bg-[#216e39] dark:bg-[#39d353]";
    case 0:
    default:
      return "bg-[#ebedf0] dark:bg-[#21262d]";
  }
}

export const GitHubContributionsCard: React.FC<GitHubContributionsCardProps> = ({
  initialUsername = "",
  initialSummary = null,
  onUsernameSaved,
  onSummaryLoaded,
  onOpenEvidence,
}) => {
  const [usernameInput, setUsernameInput] = useState(initialUsername);
  const [summary, setSummary] = useState<GitHubContributionSummary | null>(() => {
    if (initialSummary) return initialSummary;
    if (initialUsername) return loadGithubContribCache(initialUsername)?.summary ?? null;
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(null);

  // Uses stale-while-revalidate AJAX so cached heatmaps stay visible while syncing silently
  const loadContributions = async (targetUser: string, options?: { background?: boolean }) => {
    const clean = targetUser.trim().replace(/^@+/, "");
    if (!clean) return;

    const isBackground = Boolean(options?.background);
    if (isBackground) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMsg(null);

    try {
      const data = await getGithubContributions(clean);
      setSummary(data);
      setHoveredDay(null);
      saveGithubContribCache(data);
      onUsernameSaved?.(data.username);
      onSummaryLoaded?.(data);
    } catch (err: any) {
      // Only show a blocking banner if there's no cached graph to keep on screen
      if (!isBackground) {
        setErrorMsg(err?.message || "Unable to load GitHub commits for this username.");
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!initialUsername || !initialUsername.trim()) return;
    const clean = initialUsername.trim().replace(/^@+/, "");
    setUsernameInput(clean);

    const cached = loadGithubContribCache(clean);
    if (cached?.summary) {
      setSummary(cached.summary);
      if (cached.isFresh) return;
      void loadContributions(clean, { background: true });
      return;
    }

    if (initialSummary && initialSummary.username.toLowerCase() === clean.toLowerCase()) {
      setSummary(initialSummary);
      void loadContributions(clean, { background: true });
      return;
    }

    void loadContributions(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadContributions(usernameInput, { background: Boolean(summary && summary.username.toLowerCase() === usernameInput.trim().replace(/^@+/, "").toLowerCase()) });
  };

  // Group ordered days into calendar Sunday-Saturday weeks (supporting partial start/end weeks cleanly)
  const weeks = useMemo(() => {
    if (!summary?.days?.length) return [];
    const grouped: Array<Array<GitHubContributionDay | null>> = [];
    let currentWeek: Array<GitHubContributionDay | null> = Array(7).fill(null);

    summary.days.forEach((day, index) => {
      const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
      if (index > 0 && weekday === 0) {
        grouped.push(currentWeek);
        currentWeek = Array(7).fill(null);
      }
      currentWeek[weekday] = day;
    });

    if (currentWeek.some(Boolean)) {
      grouped.push(currentWeek);
    }
    return grouped;
  }, [summary?.days]);

  // Month headers aligned cleanly without overlapping labels on narrow leading weeks
  const monthLabels = useMemo(() => {
    const labels: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = -1;
    let lastPlacedWeek = -4;

    weeks.forEach((week, idx) => {
      const sampleDay = week.find((d) => d !== null);
      if (!sampleDay) return;
      const month = new Date(`${sampleDay.date}T00:00:00Z`).getUTCMonth();
      if (month !== lastMonth) {
        if (idx - lastPlacedWeek >= 3) {
          labels.push({ weekIndex: idx, label: MONTH_NAMES[month] });
          lastPlacedWeek = idx;
        }
        lastMonth = month;
      }
    });
    return labels;
  }, [weeks]);

  return (
    <section
      className="bg-surface-canvas border border-border-subtle rounded-lg p-5 sm:p-6 shadow-subtle space-y-5 min-w-0 animate-stage-enter"
      data-testid="github-contributions-card"
    >
      {/* Header + Username Lookup Form */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-content-primary">
            <GitBranch size={16} strokeWidth={1.5} className="text-brand-blue shrink-0" />
            <h2 className="text-base sm:text-lg font-medium tracking-tight">
              GitHub activity
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-content-secondary">
            Live 1-year contribution calendar, active streak, and recent commits from your GitHub profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search
              size={14}
              strokeWidth={1.5}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none"
            />
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="GitHub username (e.g. torvalds)"
              className="w-full !pl-8 pr-3 py-1.5 text-xs sm:text-sm bg-surface-subtle border border-border-subtle rounded-md text-content-primary focus:outline-none focus:ring-1 focus:ring-brand-blue"
              data-testid="dashboard-github-username-input"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || isRefreshing || !usernameInput.trim()}
            data-testid="dashboard-github-load-btn"
            className="px-3.5 py-2 rounded-md bg-brand-blue hover:bg-brand-dark text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <RefreshCw size={13} strokeWidth={1.5} className="animate-spin" />
                <span>Loading...</span>
              </>
            ) : isRefreshing ? (
              <>
                <RefreshCw size={13} strokeWidth={1.5} className="animate-spin" />
                <span>Syncing</span>
              </>
            ) : (
              <span>Show Commits</span>
            )}
          </button>

          {summary && (
            <button
              type="button"
              onClick={() => void loadContributions(summary.username, { background: true })}
              disabled={isLoading || isRefreshing}
              title="Refresh GitHub activity via AJAX"
              aria-label="Refresh GitHub activity"
              data-testid="dashboard-github-refresh-btn"
              className="p-2 rounded-md border border-border-subtle bg-surface-subtle hover:bg-surface-muted text-content-secondary hover:text-content-primary transition-colors shrink-0 disabled:opacity-50"
            >
              <RefreshCw size={14} strokeWidth={1.5} className={isRefreshing ? "animate-spin" : ""} />
            </button>
          )}
        </form>
      </div>

      {errorMsg && (
        <div
          className="p-3 rounded-md bg-red-500/10 border border-red-500/25 text-xs text-status-error flex items-center gap-2"
          data-testid="github-contrib-error"
        >
          <AlertCircle size={15} strokeWidth={1.5} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {summary ? (
        <div className="space-y-5">
          {/* Profile Identity + Quick Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-surface-subtle border border-border-subtle">
            <div className="flex items-center gap-3 min-w-0">
              {summary.avatarUrl ? (
                <img
                  src={summary.avatarUrl}
                  alt={summary.username}
                  className="w-10 h-10 rounded-md border border-border-subtle shrink-0 object-cover"
                />
              ) : (
                <span className="w-10 h-10 rounded-md bg-brand-light text-brand-blue flex items-center justify-center text-sm font-medium shrink-0">
                  {summary.username.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-content-primary truncate">
                    {summary.name || summary.username}
                  </span>
                  <span className="text-xs font-mono text-content-muted">@{summary.username}</span>
                  {summary.publicRepos > 0 && (
                    <span className="text-xs font-mono text-content-muted tabular-nums">
                      · {summary.publicRepos} repos
                    </span>
                  )}
                </div>
                {summary.bio && (
                  <p className="text-xs text-content-secondary truncate mt-0.5">{summary.bio}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 flex-wrap text-xs">
              <a
                href={summary.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-content-secondary hover:text-content-primary transition-colors font-mono"
              >
                <span>GitHub</span>
                <ExternalLink size={12} strokeWidth={1.5} />
              </a>
              {onOpenEvidence && (
                <button
                  type="button"
                  onClick={onOpenEvidence}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border-subtle bg-surface-canvas hover:bg-surface-muted text-content-primary font-medium transition-colors"
                >
                  <ShieldCheck size={13} strokeWidth={1.5} className="text-brand-blue" />
                  <span>Full Evidence Audit</span>
                </button>
              )}
            </div>
          </div>

          {/* 4 Activity Figures with Live & Longest Streaks */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle">
              <div className="text-xs text-content-secondary">Contributions (1y)</div>
              <div className="text-xl font-medium tabular-nums text-content-primary mt-0.5">
                {summary.totalCommitsShown.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle">
              <div className="text-xs text-content-secondary">Current Streak</div>
              <div className="text-xl font-medium tabular-nums text-content-primary mt-0.5">
                {summary.currentStreak}d
              </div>
            </div>
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle">
              <div className="text-xs text-content-secondary">Longest Streak</div>
              <div className="text-xl font-medium tabular-nums text-content-primary mt-0.5">
                {summary.longestStreak}d
              </div>
            </div>
            <div className="p-3 rounded-md bg-surface-subtle border border-border-subtle">
              <div className="text-xs text-content-secondary">Active Days</div>
              <div className="text-xl font-medium tabular-nums text-content-primary mt-0.5">
                {summary.activeDaysCount}
              </div>
            </div>
          </div>

          {/* GitHub-Style Full-Year Contribution Heatmap */}
          <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="inline-flex flex-col gap-1.5 min-w-[700px]">
                {/* Month Labels Row */}
                <div className="flex pl-8 text-[11px] font-mono text-content-muted h-4 relative">
                  {monthLabels.map((m) => (
                    <span
                      key={`${m.label}-${m.weekIndex}`}
                      style={{ left: `${32 + m.weekIndex * 14}px` }}
                      className="absolute"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>

                {/* Day Labels + Calendar Columns */}
                <div className="flex gap-1.5 items-start">
                  <div className="flex flex-col gap-[3px] text-[10px] font-mono text-content-muted pr-1">
                    {DAY_LABELS.map((lbl, idx) => (
                      <span key={idx} className="h-[11px] leading-[11px]">
                        {lbl}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-[3px]" data-testid="github-heatmap-grid">
                    {weeks.map((week, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-[3px]">
                        {week.map((day, dIdx) =>
                          day ? (
                            <button
                              key={day.date}
                              type="button"
                              onMouseEnter={() => setHoveredDay(day)}
                              onFocus={() => setHoveredDay(day)}
                              aria-label={`${day.count} contributions on ${day.date}`}
                              title={`${day.count} ${day.count === 1 ? "contribution" : "contributions"} on ${day.date}`}
                              className={`w-[11px] h-[11px] rounded-[3px] transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-blue ${getSquareColorClass(
                                day.level
                              )}`}
                            />
                          ) : (
                            <span key={`empty-${wIdx}-${dIdx}`} className="w-[11px] h-[11px]" />
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Totals & Color Ramp Legend */}
            <div className="flex items-center justify-between gap-3 flex-wrap pt-1 text-xs">
              <span className="font-mono text-content-secondary tabular-nums">
                {hoveredDay
                  ? `${hoveredDay.count} ${hoveredDay.count === 1 ? "contribution" : "contributions"} on ${hoveredDay.date}`
                  : `${summary.totalCommitsShown.toLocaleString()} contributions in the last year`}
              </span>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-content-muted">
                <span>Less</span>
                <span className={`w-[11px] h-[11px] rounded-[3px] ${getSquareColorClass(0)}`} />
                <span className={`w-[11px] h-[11px] rounded-[3px] ${getSquareColorClass(1)}`} />
                <span className={`w-[11px] h-[11px] rounded-[3px] ${getSquareColorClass(2)}`} />
                <span className={`w-[11px] h-[11px] rounded-[3px] ${getSquareColorClass(3)}`} />
                <span className={`w-[11px] h-[11px] rounded-[3px] ${getSquareColorClass(4)}`} />
                <span>More</span>
              </div>
            </div>

            {summary.topLanguages.length > 0 && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-border-subtle text-[11px] font-mono text-content-muted">
                <div className="flex items-center gap-3 flex-wrap">
                  {summary.topLanguages.map((lang) => (
                    <span key={lang.name}>
                      {lang.name} {lang.percentage}%
                    </span>
                  ))}
                </div>
                <span className="truncate">{summary.sourceNote}</span>
              </div>
            )}
          </div>

          {/* Recent Commits List */}
          {summary.recentCommits.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-content-secondary">Recent Commits</div>
              <div className="border border-border-subtle rounded-md divide-y divide-border-subtle bg-surface-subtle">
                {summary.recentCommits.slice(0, 5).map((commit) => (
                  <a
                    key={commit.sha + commit.date}
                    href={commit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-muted/70 transition-colors text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GitCommitHorizontal size={14} strokeWidth={1.5} className="text-brand-blue shrink-0" />
                      <span className="font-mono text-content-muted shrink-0">{commit.sha}</span>
                      <span className="text-content-primary truncate">{commit.message}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-content-muted font-mono">
                      <span className="hidden sm:inline truncate max-w-[160px]">{commit.repo}</span>
                      <span>
                        {new Date(commit.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-lg bg-surface-subtle border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-content-secondary">
          <span>
            Connect any public GitHub username above to visualize your 52-week commit heatmap and corroborate code evidence automatically.
          </span>
          <span className="font-mono text-content-muted shrink-0">Read-only REST API</span>
        </div>
      )}
    </section>
  );
};
