import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileSearch,
  GitCompare,
  XCircle,
} from "lucide-react";
import { Button } from "../common/Button.js";
import { Badge } from "../common/Badge.js";
import { BlurFade } from "@/components/ui/blur-fade";
import { GAP_ENGINE_EXAMPLES } from "./landingData.js";

type FilterKey = "all" | "match" | "partial" | "gap";

const FILTER_TABS: Array<{ id: FilterKey; label: string }> = [
  { id: "all", label: "All tiers" },
  { id: "match", label: "Match" },
  { id: "partial", label: "Weak" },
  { id: "gap", label: "Gap" },
];

interface LandingVerificationProps {
  onEnterApp: () => void;
}

export const LandingVerification: React.FC<LandingVerificationProps> = ({
  onEnterApp,
}) => {
  const [filter, setFilter] = useState<FilterKey>("all");

  const visibleRows =
    filter === "all"
      ? GAP_ENGINE_EXAMPLES
      : GAP_ENGINE_EXAMPLES.filter((item) => item.category === filter);

  const renderIcon = (category: "match" | "partial" | "gap") => {
    if (category === "match") {
      return <CheckCircle2 size={17} strokeWidth={1.75} className="text-status-success shrink-0 mt-0.5" />;
    }
    if (category === "partial") {
      return <AlertTriangle size={17} strokeWidth={1.75} className="text-status-warning shrink-0 mt-0.5" />;
    }
    return <XCircle size={17} strokeWidth={1.75} className="text-status-error shrink-0 mt-0.5" />;
  };

  return (
    <section
      id="verification-model"
      className="py-16 md:py-20 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-16"
    >
      <div className="lg:col-span-5 space-y-5">
        <BlurFade inView inViewMargin="-40px" duration={0.4}>
          <div className="bg-surface-canvas border border-border-strong/50 rounded-xl p-6 space-y-3 shadow-subtle hover:border-border-strong transition-colors duration-200">
            <div className="flex items-center gap-2.5 text-content-primary">
              <span className="w-8 h-8 rounded-md bg-surface-muted border border-border-subtle flex items-center justify-center text-content-primary">
                <Code2 size={16} strokeWidth={1.75} />
              </span>
              <h3 className="text-base sm:text-lg font-semibold">Claimed vs. Demonstrated Skills</h3>
            </div>
            <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
              Anyone can list Docker or Testing in a skills section. SkillTwin inspects project
              bullets, architecture, and GitHub codebase evidence to assign honest proficiency
              levels.
            </p>
          </div>
        </BlurFade>

        <BlurFade inView inViewMargin="-40px" delay={0.08} duration={0.4}>
          <div className="bg-surface-canvas border border-border-strong/50 rounded-xl p-6 space-y-3 shadow-subtle hover:border-border-strong transition-colors duration-200">
            <div className="flex items-center gap-2.5 text-content-primary">
              <span className="w-8 h-8 rounded-md bg-surface-muted border border-border-subtle flex items-center justify-center text-content-primary">
                <FileSearch size={16} strokeWidth={1.75} />
              </span>
              <h3 className="text-base sm:text-lg font-semibold">Zero-Hallucination Optimization</h3>
            </div>
            <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
              Never fabricates percentages or unpracticed tools. Proposes grounded bullet
              improvements and flags exactly where missing evidence must be built first.
            </p>
          </div>
        </BlurFade>
      </div>

      <BlurFade inView inViewMargin="-40px" delay={0.1} duration={0.42} className="lg:col-span-7">
        <div className="bg-surface-canvas border border-border-strong/60 rounded-xl p-6 sm:p-7 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-4 border-b border-border-subtle">
            <div>
              <div className="flex items-center gap-2">
                <GitCompare size={18} strokeWidth={1.75} className="text-brand-blue" />
                <h3 className="text-base sm:text-lg font-semibold text-content-primary">
                  Deterministic 5-Tier Gap Engine
                </h3>
              </div>
              <p className="text-sm text-content-secondary mt-1">
                Transparent requirement classification rather than opaque scoring
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={onEnterApp}>
              Analyze Your Resume
            </Button>
          </div>

          {/* Interactive Filter Pills */}
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-subtle border border-border-subtle mb-3"
            role="tablist"
            aria-label="Filter gap tier examples"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`relative px-3 py-1 rounded-md text-xs font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 ${
                    active ? "text-content-primary" : "text-content-secondary hover:text-content-primary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="verification-filter-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md bg-surface-canvas border border-border-subtle shadow-subtle"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-border-subtle min-h-[210px]">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleRows.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                  className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {renderIcon(item.category)}
                    <div>
                      <div className="text-sm sm:text-[15px] font-semibold text-content-primary">
                        {item.skill}
                      </div>
                      <div className="text-sm text-content-secondary mt-0.5 leading-relaxed">
                        {item.description}
                      </div>
                      <div className="text-xs font-mono text-content-muted mt-1.5">
                        Source: {item.evidenceSource}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 pl-7 sm:pl-0">
                    <Badge variant={item.variant}>{item.badge}</Badge>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </BlurFade>
    </section>
  );
};
