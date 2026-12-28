import React from "react";
import { BlurFade } from "@/components/ui/blur-fade";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import { PIPELINE_STEPS, SUPPORTED_SIGNALS } from "./landingData.js";

export const LandingPipeline: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="py-16 md:py-20 border-b border-border-subtle scroll-mt-16"
    >
      <BlurFade inView inViewMargin="-40px" duration={0.4}>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-8">
          <h2 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.025em] text-content-primary">
            How SkillTwin evaluates career readiness
          </h2>
          <span className="text-sm text-content-secondary">
            Deterministic pipeline · Zero invented metrics
          </span>
        </div>
      </BlurFade>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-border-strong/60 rounded-xl bg-surface-canvas overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-border-subtle shadow-subtle">
        {PIPELINE_STEPS.map((item, idx) => (
          <BlurFade
            key={item.step}
            inView
            inViewMargin="-30px"
            delay={idx * 0.05}
            duration={0.38}
            className="h-full"
          >
            <div className="p-5 h-full flex flex-col gap-2.5 bg-surface-canvas hover:bg-surface-subtle transition-colors duration-200">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center h-6 px-2 rounded-sm bg-brand-light text-brand-dark font-mono text-xs font-semibold tabular-nums border border-border-subtle">
                  {item.step}
                </span>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:block h-px flex-1 ml-3 bg-border-subtle"
                  />
                )}
              </div>
              <h3 className="text-[15px] font-semibold text-content-primary mt-1">
                {item.title}
              </h3>
              <p className="text-sm text-content-secondary leading-relaxed">
                {item.detail}
              </p>
            </div>
          </BlurFade>
        ))}
      </div>

      {/* Subtle Signal Coverage Slider */}
      <div className="mt-8 pt-6 border-t border-border-subtle/70">
        <InfiniteSlider
          gap={12}
          speed={32}
          speedOnHover={12}
          className="w-full"
        >
          {SUPPORTED_SIGNALS.map((signal) => (
            <span
              key={signal}
              className="px-3.5 py-1.5 rounded-md border border-border-subtle bg-surface-canvas text-xs sm:text-[13px] font-mono text-content-secondary whitespace-nowrap shadow-subtle"
            >
              {signal}
            </span>
          ))}
        </InfiniteSlider>
      </div>
    </section>
  );
};
