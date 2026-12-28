import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { SiteNavbar } from "../layout/SiteNavbar.js";
import { LANDING_NAV_SECTIONS } from "./landingData.js";

interface LandingNavbarProps {
  onEnterApp: () => void;
  onOpenPolicy: (screen: "privacy" | "terms" | "cookies" | "ai_policy") => void;
}

const ALL_NAV_ITEMS: Array<{ id: string; label: string; kind: "section" | "policy" }> = [
  ...LANDING_NAV_SECTIONS.map((item) => ({ ...item, kind: "section" as const })),
  { id: "ai_policy", label: "AI Policy", kind: "policy" as const },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  onEnterApp,
  onOpenPolicy,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>(LANDING_NAV_SECTIONS[0].id);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const navTrackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const scrollLockRef = useRef<number | null>(null);
  const scrollLockTimerRef = useRef<number | null>(null);

  const measureActivePill = useCallback(() => {
    const activeBtn = itemRefs.current[activeNav];
    if (!activeBtn) return;
    setPillStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [activeNav]);

  // Measure immediately after activeNav updates (and re-measure on resize/font load)
  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(measureActivePill);
    return () => window.cancelAnimationFrame(frame);
  }, [measureActivePill]);

  useEffect(() => {
    const track = navTrackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureActivePill());
    observer.observe(track);
    return () => observer.disconnect();
  }, [measureActivePill]);

  // Scroll-spy for section headings (paused briefly during programmatic smooth scroll
  // so the pill moves straight to the clicked item without ping-ponging mid-scroll)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = LANDING_NAV_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (scrollLockRef.current !== null) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -58% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (scrollLockTimerRef.current !== null) {
        window.clearTimeout(scrollLockTimerRef.current);
      }
    };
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

  const lockScrollSpyBriefly = () => {
    scrollLockRef.current = Date.now();
    if (scrollLockTimerRef.current !== null) {
      window.clearTimeout(scrollLockTimerRef.current);
    }
    scrollLockTimerRef.current = window.setTimeout(() => {
      scrollLockRef.current = null;
      scrollLockTimerRef.current = null;
    }, 800);
  };

  const handleNavClick = (item: (typeof ALL_NAV_ITEMS)[number]) => {
    setMobileNavOpen(false);
    setActiveNav(item.id);
    if (item.kind === "policy") {
      onOpenPolicy("ai_policy");
      return;
    }
    lockScrollSpyBriefly();
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToTop = () => {
    setMobileNavOpen(false);
    lockScrollSpyBriefly();
    setActiveNav(LANDING_NAV_SECTIONS[0].id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const centerNav = (
    <div
      ref={navTrackRef}
      className="relative flex items-center gap-0.5 p-1 rounded-full bg-surface-subtle/90 border border-border-subtle/80"
    >
      {/* Single pure-CSS sliding pill: zero spring, zero bounce, zero layout distortion */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-surface-canvas border border-border-subtle shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.42)] motion-reduce:transition-none ${
          pillStyle.ready
            ? "opacity-100 transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
            : "opacity-0"
        }`}
        style={{
          transform: `translate3d(${pillStyle.left}px, 0, 0)`,
          width: `${pillStyle.width}px`,
        }}
      />

      {ALL_NAV_ITEMS.map((item) => {
        const isActive = activeNav === item.id;

        return (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[item.id] = el;
            }}
            type="button"
            onClick={() => handleNavClick(item)}
            aria-current={isActive ? "location" : undefined}
            className={`relative z-10 px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-[color,background-color] duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 ${
              isActive
                ? "text-content-primary"
                : "text-content-secondary hover:text-content-primary hover:bg-surface-muted/60"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {item.kind === "section" && (
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full bg-brand-blue transition-opacity duration-200 ${
                    isActive ? "opacity-100" : "opacity-0 hidden"
                  }`}
                />
              )}
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  const rightActions = (
    <>
      <button
        type="button"
        onClick={onEnterApp}
        className="hidden sm:inline-flex h-8 items-center justify-center whitespace-nowrap rounded-full border border-border-subtle bg-surface-canvas px-4 text-[13px] font-medium text-content-primary transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:bg-surface-muted hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35"
      >
        Sign In
      </button>

      <button
        type="button"
        onClick={onEnterApp}
        className="group hidden sm:inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-content-primary px-4 text-[13px] font-medium text-surface-canvas transition-[background-color,opacity,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:opacity-90 hover:-translate-y-px hover:shadow-[var(--shadow-btn-primary-hover)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
      >
        <span>Get Started</span>
        <ArrowRight
          size={14}
          strokeWidth={1.9}
          aria-hidden="true"
          className="transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
        />
      </button>

      <button
        type="button"
        onClick={() => setMobileNavOpen((prev) => !prev)}
        aria-label="Toggle navigation menu"
        aria-expanded={mobileNavOpen}
        aria-controls="site-mobile-menu"
        className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas text-content-secondary hover:text-content-primary hover:bg-surface-muted hover:border-border-strong hover:-translate-y-px hover:shadow-[var(--shadow-btn-hover)] active:translate-y-0 active:scale-[0.97] motion-reduce:transform-none transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
      >
        {mobileNavOpen ? <X size={16} strokeWidth={1.75} /> : <Menu size={16} strokeWidth={1.75} />}
      </button>
    </>
  );

  const mobileDrawer = (
    <div className="p-3 space-y-1">
      {ALL_NAV_ITEMS.map((item) => {
        const isActive = activeNav === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item)}
            aria-current={isActive ? "location" : undefined}
            className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-[background-color,color] duration-200 ${
              isActive
                ? "bg-surface-muted text-content-primary border border-border-subtle"
                : "text-content-secondary hover:text-content-primary hover:bg-surface-subtle"
            }`}
          >
            <span>{item.label}</span>
            {isActive && item.kind === "section" && (
              <span className="w-1.5 h-1.5 rounded-full bg-brand-blue" />
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => {
          setMobileNavOpen(false);
          onOpenPolicy("privacy");
        }}
        className="block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-[background-color,color] duration-200"
      >
        Privacy &amp; Policies
      </button>
      <div className="pt-2.5 mt-1.5 border-t border-border-subtle grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEnterApp}
          className="h-9 rounded-full border border-border-subtle bg-surface-canvas text-sm font-medium text-content-primary hover:bg-surface-muted hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] transition-[background-color,border-color,box-shadow] duration-300"
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={onEnterApp}
          className="h-9 rounded-full bg-content-primary text-sm font-medium text-surface-canvas hover:opacity-90 hover:shadow-[var(--shadow-btn-primary-hover)] transition-[opacity,box-shadow] duration-300"
        >
          Get Started
        </button>
      </div>
    </div>
  );

  return (
    <SiteNavbar
      onLogoClick={scrollToTop}
      logoSize="md"
      centerSlot={centerNav}
      rightSlot={rightActions}
      mobileMenuOpen={mobileNavOpen}
      mobileDrawer={mobileDrawer}
    />
  );
};
