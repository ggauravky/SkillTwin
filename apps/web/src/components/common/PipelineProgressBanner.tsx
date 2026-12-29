import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export interface PipelineStage {
  upTo: number;
  label: string;
}

interface PipelineProgressBannerProps {
  active: boolean;
  title: string;
  targetLabel: string;
  stages: PipelineStage[];
  rightCaption?: string;
  onProgressChange?: (progress: number) => void;
}

export const PipelineProgressBanner: React.FC<PipelineProgressBannerProps> = ({
  active,
  title,
  targetLabel,
  stages,
  rightCaption,
  onProgressChange,
}) => {
  const [progress, setProgress] = useState(6);

  // Advance smoothly along a tapering curve and pause at 94% until the API finishes
  // so long extractions feel responsive without pretending to be 100% done early.
  useEffect(() => {
    if (!active) {
      setProgress(6);
      onProgressChange?.(0);
      return;
    }

    setProgress(6);
    onProgressChange?.(6);

    const intervalId = window.setInterval(() => {
      setProgress((prev) => {
        let step = 0.2;
        if (prev < 24) step = 2.1;
        else if (prev < 52) step = 1.3;
        else if (prev < 78) step = 0.65;
        else if (prev < 94) step = 0.25;
        else step = 0;

        const next = Math.min(94, Number((prev + step).toFixed(1)));
        onProgressChange?.(next);
        return next;
      });
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [active]);

  if (!active) return null;

  const activeStage =
    stages.find((stage) => progress <= stage.upTo) ||
    stages[stages.length - 1] || { upTo: 100, label: "Processing..." };

  const roundedPct = Math.round(progress);

  return (
    <div
      className="bg-brand-light border border-border-active rounded-lg p-4 flex flex-col gap-2.5"
      data-testid="pipeline-progress-banner"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="text-xs font-semibold text-brand-blue flex items-center gap-2">
          <Loader2 className="animate-spin shrink-0" size={14} strokeWidth={1.5} />
          <span>{title}</span>
        </span>
        <div className="flex items-center gap-2.5 text-xs font-mono text-content-secondary">
          <span className="truncate max-w-[260px]">{targetLabel}</span>
          <span className="tabular-nums font-semibold text-brand-dark">{roundedPct}%</span>
        </div>
      </div>

      <div
        className="w-full bg-surface-muted rounded-full h-1.5 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={roundedPct}
      >
        <div
          className="bg-brand-blue h-1.5 w-full rounded-full origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }}
        />
      </div>

      <div className="text-xs text-content-secondary flex items-center justify-between gap-3 flex-wrap">
        <span data-testid="pipeline-progress-stage">{activeStage.label}</span>
        {rightCaption && (
          <span className="font-mono text-xs text-content-muted">{rightCaption}</span>
        )}
      </div>
    </div>
  );
};
