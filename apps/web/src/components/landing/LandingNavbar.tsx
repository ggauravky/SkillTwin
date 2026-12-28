import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Menu, X } from "lucide-react";
import { SkillTwinLogo } from "../common/SkillTwinLogo.js";
import { Button } from "../common/Button.js";
import { ThemeToggle } from "../common/ThemeToggle.js";
import { LANDING_NAV_SECTIONS } from "./landingData.js";

interface LandingNavbarProps {
  onEnterApp: () => void;
  onOpenPolicy: (screen: "privacy" | "terms" | "cookies" | "ai_policy") => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  onEnterApp,
  onOpenPolicy,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 16);
      if (window.scrollY < 140) {
        setActiveSection("");
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = LANDING_NAV_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  const scrollToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToTop = () => {
    setMobileNavOpen(false);
    setActiveSection("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        isScrolled
          ? "bg-surface-canvas/90 backdrop-blur-md border-b border-border-strong/70 shadow-card"
          : "bg-surface-canvas/95 border-b border-border-subtle"
      }`}
    >
      {/* Subtle Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-brand-blue pointer-events-none"
        style={{ scaleX: smoothProgress, opacity: isScrolled ? 1 : 0 }}
      />

      <nav
        aria-label="Primary"
        className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4"
      >
        {/* Left: Clean Brand Lockup */}
        <button
          type="button"
          onClick={scrollToTop}
          className="inline-flex items-center rounded-md py-1 pr-2 -ml-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 transition-opacity hover:opacity-90"
          aria-label="SkillTwin home"
        >
          <SkillTwinLogo size="md" />
        </button>

        {/* Center: Clean Section Navigation Pill Bar */}
        <div className="hidden md:flex items-center gap-0.5 p-1 rounded-lg bg-surface-subtle border border-border-subtle/80">
          {LANDING_NAV_SECTIONS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                aria-current={isActive ? "location" : undefined}
                className={`relative px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 ${
                  isActive
                    ? "text-content-primary"
                    : "text-content-secondary hover:text-content-primary"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="landing-nav-pill"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-surface-canvas border border-border-subtle shadow-subtle"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onOpenPolicy("ai_policy")}
            className="px-3.5 py-1.5 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-canvas/70 transition-[color,background-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
          >
            AI Policy
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <Button
            variant="outline"
            size="sm"
            onClick={onEnterApp}
            className="hidden sm:inline-flex"
          >
            Sign In
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onEnterApp}
          >
            Get Started
          </Button>
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
            aria-controls="landing-mobile-menu"
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-surface-canvas text-content-secondary hover:text-content-primary hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 motion-reduce:transform-none transition-[background-color,border-color,color,box-shadow,transform] duration-200"
          >
            {mobileNavOpen ? <X size={16} strokeWidth={1.75} /> : <Menu size={16} strokeWidth={1.75} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence initial={false}>
        {mobileNavOpen && (
          <motion.div
            id="landing-mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
            className="md:hidden overflow-hidden border-t border-border-subtle bg-surface-canvas"
          >
            <div className="px-4 py-3 space-y-1">
              {LANDING_NAV_SECTIONS.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    aria-current={isActive ? "location" : undefined}
                    className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-light text-brand-dark border border-border-subtle"
                        : "text-content-secondary hover:text-content-primary hover:bg-surface-subtle"
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onOpenPolicy("ai_policy");
                }}
                className="block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                AI Policy
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onOpenPolicy("privacy");
                }}
                className="block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                Privacy &amp; Policies
              </button>
              <div className="pt-2.5 mt-1.5 border-t border-border-subtle flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onEnterApp} className="w-full justify-center">
                  Sign In
                </Button>
                <Button variant="primary" size="sm" onClick={onEnterApp} className="w-full justify-center">
                  Get Started
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
