import React from "react";
import { ArrowRight } from "lucide-react";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";
import { FooterWordmarkBand } from "../common/FooterWordmarkBand.js";
import { Button } from "../common/Button.js";
import { BlurFade } from "@/components/ui/blur-fade";

interface LandingFooterProps {
  onEnterApp: () => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenPolicy: (screen: "privacy" | "terms" | "cookies" | "ai_policy") => void;
}

export const LandingCta: React.FC<{ onEnterApp: () => void }> = ({ onEnterApp }) => {
  return (
    <section className="pt-16 pb-4">
      <BlurFade inView inViewMargin="-40px" duration={0.42}>
        <div className="bg-surface-canvas border border-border-strong/60 rounded-xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-card">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-[30px] font-semibold tracking-[-0.025em] text-content-primary">
              Benchmark your resume against a real role
            </h2>
            <p className="text-base text-content-secondary leading-relaxed">
              Upload a PDF or paste your current resume to inspect claimed versus verified
              competencies and compile a clean LaTeX resume.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              onClick={onEnterApp}
              icon={<ArrowRight size={17} strokeWidth={1.75} />}
              className="text-[15px] px-6"
            >
              Open SkillTwin Workspace
            </Button>
          </div>
        </div>
      </BlurFade>
    </section>
  );
};

export const LandingFooter: React.FC<LandingFooterProps> = ({
  onEnterApp,
  onScrollToSection,
  onOpenPolicy,
}) => {
  return (
    <footer
      id="policies"
      className="border-t border-border-subtle bg-surface-canvas overflow-hidden"
      data-testid="landing-footer"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <SkillTwinLogo size="md" />
          <p className="text-sm text-content-secondary leading-relaxed max-w-sm">
            Evidence-based career twin for engineers. Grounded skill matrices, gap diagnostics, ATS
            LaTeX resumes, and verifiable public profiles.
          </p>
          <div className="pt-1 text-sm text-content-muted">
            Contact:{" "}
            <a
              href="mailto:support@skilltwin.dev"
              className="text-content-primary hover:text-brand-blue hover:underline font-medium transition-colors"
            >
              support@skilltwin.dev
            </a>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-content-primary">Platform</h3>
          <ul className="space-y-2 text-sm text-content-secondary">
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection("how-it-works")}
                className="hover:text-content-primary transition-colors"
              >
                How it works
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection("capabilities")}
                className="hover:text-content-primary transition-colors"
              >
                Capabilities
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection("verification-model")}
                className="hover:text-content-primary transition-colors"
              >
                Verification Model
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection("faq")}
                className="hover:text-content-primary transition-colors"
              >
                FAQ
              </button>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-content-primary">Workspace</h3>
          <ul className="space-y-2 text-sm text-content-secondary">
            <li>
              <button
                type="button"
                onClick={onEnterApp}
                className="hover:text-content-primary transition-colors"
              >
                Skill Matrix
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onEnterApp}
                className="hover:text-content-primary transition-colors"
              >
                LaTeX Resume Studio
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onEnterApp}
                className="hover:text-content-primary transition-colors"
              >
                GitHub Evidence
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onEnterApp}
                className="hover:text-content-primary transition-colors"
              >
                Public Twin Dossier
              </button>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-content-primary">Legal &amp; Policies</h3>
          <ul className="space-y-2 text-sm text-content-secondary">
            <li>
              <button
                type="button"
                onClick={() => onOpenPolicy("privacy")}
                className="hover:text-content-primary transition-colors"
                data-testid="footer-privacy-link"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPolicy("terms")}
                className="hover:text-content-primary transition-colors"
                data-testid="footer-terms-link"
              >
                Terms of Service
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPolicy("cookies")}
                className="hover:text-content-primary transition-colors"
                data-testid="footer-cookies-link"
              >
                Cookie &amp; Session Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPolicy("ai_policy")}
                className="hover:text-content-primary transition-colors"
                data-testid="footer-ai-policy-link"
              >
                AI &amp; Evidence Transparency
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border-subtle">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-content-muted">
          <span>© 2026 SkillTwin. All rights reserved.</span>
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenPolicy("privacy")}
              className="hover:text-content-primary transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy("terms")}
              className="hover:text-content-primary transition-colors"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy("cookies")}
              className="hover:text-content-primary transition-colors"
            >
              Cookies
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy("ai_policy")}
              className="hover:text-content-primary transition-colors"
            >
              AI Transparency
            </button>
          </div>
        </div>
      </div>

      <FooterWordmarkBand />
    </footer>
  );
};
