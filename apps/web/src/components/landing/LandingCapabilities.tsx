import React from "react";
import { CheckCircle2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { WORKSPACE_CAPABILITIES, type CapabilitySpec } from "./landingData.js";

const CapabilityVisual: React.FC<{ id: CapabilitySpec["id"] }> = ({ id }) => {
  switch (id) {
    case "latex":
      return (
        <div
          aria-hidden="true"
          className="rounded-lg border border-border-subtle bg-surface-subtle p-3.5 flex items-center gap-3.5"
        >
          <div className="w-16 h-20 rounded-sm bg-surface-canvas border border-border-strong/60 p-2 flex flex-col gap-1.5 shadow-subtle shrink-0">
            <div className="h-1.5 w-9 rounded-full bg-content-primary/80" />
            <div className="h-1 w-11 rounded-full bg-border-strong" />
            <div className="h-px w-full bg-border-subtle my-0.5" />
            <div className="h-1 w-full rounded-full bg-border-strong/80" />
            <div className="h-1 w-10 rounded-full bg-border-strong/80" />
            <div className="h-1 w-full rounded-full bg-border-strong/60" />
            <div className="h-1 w-8 rounded-full bg-brand-blue/60 mt-auto" />
          </div>
          <div className="min-w-0 space-y-1.5 font-mono text-[11px]">
            <div className="text-content-primary font-medium truncate">jakes-resume.tex</div>
            <div className="text-content-muted truncate">\section&#123;Experience&#125;</div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-surface-canvas border border-border-subtle text-status-success">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
              <span>1 page · ATS clean</span>
            </div>
          </div>
        </div>
      );
    case "github":
      return (
        <div
          aria-hidden="true"
          className="rounded-lg border border-border-subtle bg-surface-subtle p-3.5 space-y-2 font-mono text-[11px]"
        >
          <div className="flex items-center justify-between text-content-secondary">
            <span className="truncate">github.com/alex/api-core</span>
            <span className="text-status-success font-medium">VERIFIED</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-2 rounded-sm bg-brand-blue" />
            <div className="h-2 rounded-sm bg-brand-blue/60" />
            <div className="h-2 rounded-sm bg-border-strong" />
          </div>
          <div className="flex items-center justify-between text-content-muted">
            <span>TypeScript · Node.js</span>
            <span>REST API</span>
          </div>
        </div>
      );
    case "simulator":
      return (
        <div
          aria-hidden="true"
          className="rounded-lg border border-border-subtle bg-surface-subtle p-3.5 space-y-2 text-xs"
        >
          <div className="px-2.5 py-1.5 rounded-md bg-surface-canvas border border-border-subtle text-content-primary">
            “How did you invalidate stale cache keys on profile updates?”
          </div>
          <div className="flex items-center justify-between px-1 text-[11px] font-mono text-content-muted">
            <span>Focus: Redis · Gap targeted</span>
            <span className="text-brand-blue font-medium">Depth 82/100</span>
          </div>
        </div>
      );
    case "public-twin":
      return (
        <div
          aria-hidden="true"
          className="rounded-lg border border-border-subtle bg-surface-subtle p-3.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="font-mono text-xs font-medium text-brand-blue truncate">
              skilltwin.dev/@alexdev
            </div>
            <div className="text-[11px] text-content-muted mt-0.5 truncate">
              Recruiter JD matcher enabled
            </div>
          </div>
          <span className="px-2 py-1 rounded-sm bg-surface-canvas border border-border-subtle text-[11px] font-mono font-semibold text-status-success shrink-0">
            Public
          </span>
        </div>
      );
  }
};

export const LandingCapabilities: React.FC = () => {
  return (
    <section
      id="capabilities"
      className="py-16 md:py-20 border-b border-border-subtle scroll-mt-16"
    >
      <BlurFade inView inViewMargin="-40px" duration={0.4}>
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.025em] text-content-primary mb-3">
            Built for evidence-first engineering careers
          </h2>
          <p className="text-base sm:text-lg text-content-secondary leading-relaxed">
            Every module in the workspace keeps your resume claims, repository proof, and interview
            preparation tied to verifiable artifacts.
          </p>
        </div>
      </BlurFade>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {WORKSPACE_CAPABILITIES.map((cap, idx) => {
          const Icon = cap.icon;
          return (
            <BlurFade
              key={cap.id}
              inView
              inViewMargin="-30px"
              delay={idx * 0.06}
              duration={0.4}
              className="h-full"
            >
              <div className="h-full bg-surface-canvas border border-border-strong/50 rounded-xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card transition-[transform,border-color,box-shadow] duration-200 motion-reduce:transform-none">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-content-primary">
                      <span className="w-9 h-9 rounded-lg bg-brand-light border border-border-subtle flex items-center justify-center text-brand-blue shrink-0">
                        <Icon size={17} strokeWidth={1.75} />
                      </span>
                      <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{cap.title}</h3>
                    </div>
                    <span className="text-xs font-mono font-medium text-content-secondary px-2.5 py-0.5 rounded-sm bg-surface-muted border border-border-subtle shrink-0">
                      {cap.tag}
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
                    {cap.description}
                  </p>

                  <CapabilityVisual id={cap.id} />
                </div>

                <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-[13px] text-content-secondary">
                  {cap.highlights.map((item) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      <CheckCircle2
                        size={14}
                        strokeWidth={1.75}
                        className="text-status-success shrink-0"
                      />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>
            </BlurFade>
          );
        })}
      </div>
    </section>
  );
};
