import React from "react";
import { MotionConfig } from "motion/react";
import { LandingNavbar } from "./LandingNavbar.js";
import { LandingHero } from "./LandingHero.js";
import { LandingPipeline } from "./LandingPipeline.js";
import { LandingCapabilities } from "./LandingCapabilities.js";
import { LandingVerification } from "./LandingVerification.js";
import { LandingFaq } from "./LandingFaq.js";
import { LandingCta, LandingFooter } from "./LandingFooter.js";

interface LandingPageProps {
  onEnterApp: () => void;
  onNavigate?: (screen: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  onNavigate,
}) => {
  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const openPolicy = (screen: "privacy" | "terms" | "cookies" | "ai_policy") => {
    if (onNavigate) {
      onNavigate(screen);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-surface-subtle text-content-primary w-full max-w-full overflow-x-clip flex flex-col">
        <LandingNavbar onEnterApp={onEnterApp} onOpenPolicy={openPolicy} />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-12 md:pt-20 pb-20">
          <LandingHero
            onEnterApp={onEnterApp}
            onInspectModel={() => scrollToSection("verification-model")}
          />
          <LandingPipeline />
          <LandingCapabilities />
          <LandingVerification onEnterApp={onEnterApp} />
          <LandingFaq />
          <LandingCta onEnterApp={onEnterApp} />
        </main>

        <LandingFooter
          onEnterApp={onEnterApp}
          onScrollToSection={scrollToSection}
          onOpenPolicy={openPolicy}
        />
      </div>
    </MotionConfig>
  );
};
