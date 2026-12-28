import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2, GitBranch } from "lucide-react";
import { Button } from "../common/Button.js";
import { Badge } from "../common/Badge.js";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { HERO_ROLE_PREVIEWS } from "./landingData.js";

interface LandingHeroProps {
  onEnterApp: () => void;
  onInspectModel: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  onEnterApp,
  onInspectModel,
}) => {
  const [selectedRoleId, setSelectedRoleId] = useState(HERO_ROLE_PREVIEWS[0].id);
  const preview =
    HERO_ROLE_PREVIEWS.find((r) => r.id === selectedRoleId) ?? HERO_ROLE_PREVIEWS[0];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pb-20 border-b border-border-subtle">
      {/* Left: Editorial Copy & Primary Action */}
      <div className="lg:col-span-6 text-left">
        <BlurFade delay={0.04} direction="up" offset={10}>
          <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-[-0.03em] leading-[1.07] text-content-primary mb-6">
            Understand your skills.{" "}
            <span className="text-brand-blue">Match them to the right opportunities.</span>
          </h1>
        </BlurFade>

        <BlurFade delay={0.12} direction="up" offset={10}>
          <p className="text-lg sm:text-[19px] text-content-secondary max-w-xl mb-8 leading-relaxed">
            Quantify your actual skills with evidence. SkillTwin evaluates claimed versus demonstrated
            technical abilities, benchmarks them against real job descriptions, and gives you transparent,
            non-hallucinatory guidance.
          </p>
        </BlurFade>

        <BlurFade delay={0.18} direction="up" offset={8}>
          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              onClick={onEnterApp}
              icon={<ArrowRight size={17} strokeWidth={1.75} />}
              className="w-full sm:w-auto justify-center text-[15px] px-6"
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onInspectModel}
              className="w-full sm:w-auto justify-center text-[15px] px-6"
            >
              Inspect Verification Model
            </Button>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[13px] text-content-secondary">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} strokeWidth={1.75} className="text-status-success shrink-0" />
              Deterministic scoring engines
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} strokeWidth={1.75} className="text-status-success shrink-0" />
              ATS-ready LaTeX PDF export
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} strokeWidth={1.75} className="text-status-success shrink-0" />
              Separate GitHub read-only check
            </span>
          </div>
        </BlurFade>
      </div>

      {/* Right: Interactive Evidence Verification Ledger Preview */}
      <div className="lg:col-span-6">
        <BlurFade delay={0.14} direction="up" offset={14}>
          <div className="bg-surface-canvas border border-border-strong/60 rounded-xl shadow-popover overflow-hidden">
            {/* Dossier Window Header + Role Switcher */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-border-subtle bg-surface-subtle flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-content-secondary font-mono min-w-0">
                <GitBranch size={14} strokeWidth={1.75} className="text-brand-blue shrink-0" />
                <span className="truncate font-medium text-content-primary">
                  {preview.targetTitle}
                </span>
              </div>

              <div
                className="inline-flex items-center p-0.5 rounded-md bg-surface-muted border border-border-subtle"
                role="tablist"
                aria-label="Sample target role"
              >
                {HERO_ROLE_PREVIEWS.map((role) => {
                  const active = role.id === selectedRoleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`relative px-2.5 py-1 rounded-sm text-xs font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 ${
                        active ? "text-content-primary" : "text-content-secondary hover:text-content-primary"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-role-pill"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-sm bg-surface-canvas border border-border-subtle shadow-subtle"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10">{role.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Verified Fit Summary Strip */}
            <div className="px-4 sm:px-5 py-3 border-b border-border-subtle flex items-center justify-between bg-surface-canvas">
              <span className="text-xs font-medium text-content-secondary">
                Sample evidence preview
              </span>
              <span className="text-sm font-mono font-semibold text-brand-blue tabular-nums">
                <NumberTicker
                  key={preview.id}
                  value={preview.fitScore}
                  startValue={preview.fitScore - 10}
                  className="text-brand-blue tracking-normal"
                />
                % Verified Fit
              </span>
            </div>

            {/* Animated Claimed vs Demonstrated Rows */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={preview.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="divide-y divide-border-subtle">
                  {preview.rows.map((row) => (
                    <div key={row.skill} className="px-4 sm:px-5 py-3.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[14px] sm:text-[15px] font-medium text-content-primary truncate">
                            {row.skill}
                          </span>
                          <Badge variant={row.variant}>{row.status}</Badge>
                        </div>
                        <span className="text-xs sm:text-sm font-mono font-medium tabular-nums text-content-secondary shrink-0">
                          {row.confidence}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-xs sm:text-[13px] text-content-muted truncate">
                          {row.evidence}
                        </span>
                        <div className="w-24 h-1.5 bg-surface-muted rounded-full overflow-hidden shrink-0">
                          <motion.div
                            className={`h-full rounded-full ${row.barColor}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${row.confidence}%` }}
                            transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Grounded Bullet Diff Preview */}
                <div className="p-4 sm:p-5 bg-surface-subtle border-t border-border-subtle space-y-2.5">
                  <div className="text-xs sm:text-sm font-medium text-content-primary">
                    Truth-checked resume revision
                  </div>
                  <div className="diff-container text-xs sm:text-[13px]">
                    <div className="diff-original">- {preview.diffBefore}</div>
                    <div className="diff-improved">+ {preview.diffAfter}</div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </BlurFade>
      </div>
    </section>
  );
};
