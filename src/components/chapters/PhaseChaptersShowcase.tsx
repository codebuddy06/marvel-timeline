"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, Film, Sparkles, Star, Tv } from "lucide-react";
import { PHASE_THEMES } from "@/lib/phases";
import { useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

export function PhaseChaptersShowcase() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activePhaseRef = useRef(1);
  const [activePhase, setActivePhase] = useState(1);
  const theme = useWatchStore((s) => s.theme);
  const { scrollTo, prefersReducedMotion } = useSmoothScroll();

  useEffect(() => {
    const root = document.documentElement;
    const setPhase = (phaseNum: number) => {
      activePhaseRef.current = phaseNum;
      setActivePhase(phaseNum);
    };

    const applyPalette = (phaseNum: number, instant = false) => {
      const targetPhase =
        PHASE_THEMES.find((p) => p.phase === phaseNum) ?? PHASE_THEMES[0];
      const palette =
        theme === "dark-cosmic" ? targetPhase.dark : targetPhase.bright;

      if (instant || prefersReducedMotion) {
        root.style.setProperty("--bg", palette.bg);
        root.style.setProperty("--accent", palette.accent);
        root.style.setProperty("--accent-secondary", palette.accentSecondary);
        root.style.setProperty("--glow", palette.glow);
        return;
      }

      gsap.to(root, {
        "--bg": palette.bg,
        "--accent": palette.accent,
        "--accent-secondary": palette.accentSecondary,
        "--glow": palette.glow,
        duration: 0.85,
        ease: "power3.out",
        overwrite: "auto",
      });
    };

    applyPalette(activePhaseRef.current, true);

    if (!wrapperRef.current) return;

    const ctx = gsap.context(() => {
      // Top scroll progress bar
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      }

      // Reset to Phase 1 color when scrolling back up into Hero
      const heroEl = document.querySelector("#hero");
      if (heroEl) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: "top center",
          end: "bottom center",
          onEnterBack: () => {
            setPhase(1);
            applyPalette(1);
          },
        });
      }

      // Per-phase color transition + staggered chapter reveal
      PHASE_THEMES.forEach((phase) => {
        const el = document.querySelector(`#phase-${phase.phase}`);
        if (!el) return;

        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 45%",
          onEnter: () => {
            setPhase(phase.phase);
            applyPalette(phase.phase);
          },
          onEnterBack: () => {
            setPhase(phase.phase);
            applyPalette(phase.phase);
          },
        });

        if (!prefersReducedMotion) {
          gsap.from(el.querySelectorAll(".chapter-stagger"), {
            y: 36,
            opacity: 0,
            duration: 0.85,
            stagger: 0.08,
            ease: "expo.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 78%",
              once: true,
            },
          });

          const watermark = el.querySelector(".chapter-watermark");
          if (watermark) {
            gsap.to(watermark, {
              yPercent: -18,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
          }
        }
      });
    }, wrapperRef);

    return () => ctx.revert();
  }, [theme, prefersReducedMotion]);

  return (
    <div ref={wrapperRef} className="relative">
      {/* Top Laser Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-50 h-[2px] bg-transparent pointer-events-none"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left scale-x-0"
          style={{
            background:
              "linear-gradient(90deg, var(--accent), var(--accent-secondary))",
            boxShadow: "0 0 12px var(--glow)",
          }}
        />
      </div>

      {/* Fixed Side Progress Rail (01–06) */}
      <aside
        aria-label="Phase chapter navigation"
        className="fixed right-4 xl:right-8 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-end gap-3"
      >
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 p-2.5 backdrop-blur-xl flex flex-col gap-2">
          {PHASE_THEMES.map((phase) => {
            const palette =
              theme === "dark-cosmic" ? phase.dark : phase.bright;
            const isCurrent = activePhase === phase.phase;
            return (
              <button
                key={phase.phase}
                type="button"
                onClick={() => scrollTo(`#phase-${phase.phase}`, -48)}
                aria-label={`Jump to ${phase.label}`}
                aria-current={isCurrent ? "step" : undefined}
                className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-right transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.18em] transition-all ${
                    isCurrent
                      ? "opacity-100 text-[var(--text)] font-semibold"
                      : "opacity-0 group-hover:opacity-80 text-[var(--muted)]"
                  }`}
                >
                  {phase.chapter}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isCurrent ? "h-6 w-2" : "h-2 w-2 opacity-50 group-hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: palette.accent,
                    boxShadow: isCurrent ? `0 0 14px ${palette.glow}` : "none",
                  }}
                />
              </button>
            );
          })}
        </div>
      </aside>

      {/* Six Full-Screen Scroll-Reactive Phase Chapters */}
      <div className="divide-y divide-[var(--border)]">
        {PHASE_THEMES.map((phase, index) => {
          const palette = theme === "dark-cosmic" ? phase.dark : phase.bright;
          const nextPhase = PHASE_THEMES[index + 1];

          return (
            <section
              key={phase.phase}
              id={`phase-${phase.phase}`}
              className="relative min-h-[88svh] flex flex-col justify-between overflow-hidden px-5 sm:px-10 py-24 sm:py-32"
            >
              {/* Chapter ambient glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 top-1/4 h-[460px] w-[460px] rounded-full blur-[140px] opacity-25"
                style={{ backgroundColor: palette.accent }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 bottom-10 h-[380px] w-[380px] rounded-full blur-[140px] opacity-20"
                style={{ backgroundColor: palette.accentSecondary }}
              />

              {/* Giant Parallax Chapter Numeral */}
              <div
                aria-hidden="true"
                className="chapter-watermark pointer-events-none absolute right-4 sm:right-14 top-14 font-display text-[clamp(8rem,22vw,20rem)] leading-none select-none opacity-[0.055] text-[var(--text)]"
              >
                {phase.chapter}
              </div>

              <div className="relative z-10 mx-auto w-full max-w-7xl">
                {/* Chapter Header */}
                <div className="chapter-stagger flex flex-wrap items-center gap-3">
                  <span
                    className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-xs uppercase tracking-[0.2em]"
                    style={{
                      borderColor: palette.accent,
                      color: palette.accent,
                      backgroundColor: "var(--surface)",
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: palette.accent }}
                    />
                    Chapter {phase.chapter} — {phase.label}
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                    {phase.saga}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                    {phase.years}
                  </span>
                </div>

                {/* Title & Narrative Grid */}
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  <div className="lg:col-span-6 space-y-6">
                    <h2 className="chapter-stagger font-display text-5xl sm:text-7xl uppercase leading-[0.9] tracking-tight text-[var(--text)]">
                      {phase.tagline}
                    </h2>

                    <p className="chapter-stagger text-base sm:text-lg leading-relaxed text-[var(--muted)]">
                      {phase.summary}
                    </p>

                    <div className="chapter-stagger grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 backdrop-blur-md">
                        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                          <Sparkles
                            className="h-3.5 w-3.5"
                            style={{ color: palette.accent }}
                          />
                          <span>Phase Motif</span>
                        </div>
                        <p className="mt-2 text-sm font-medium text-[var(--text)]">
                          {phase.motif}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 backdrop-blur-md">
                        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                          <Star
                            className="h-3.5 w-3.5"
                            style={{ color: palette.accentSecondary }}
                          />
                          <span>Turning Point</span>
                        </div>
                        <p className="mt-2 text-sm font-medium text-[var(--text)]">
                          {phase.turningPoint}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Spotlight Releases for this Phase */}
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {phase.featured.map((entry, idx) => {
                      const FormatIcon =
                        entry.format === "Film" ? Film : Tv;
                      return (
                        <article
                          key={entry.title}
                          className="chapter-stagger group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
                          style={{
                            boxShadow: `0 18px 36px -24px ${palette.glow}`,
                          }}
                        >
                          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                            <span
                              className="inline-flex items-center gap-1.5"
                              style={{ color: palette.accent }}
                            >
                              <FormatIcon className="h-3.5 w-3.5" />
                              {entry.format}
                            </span>
                            <span className="text-[var(--muted)]">
                              {entry.year}
                            </span>
                          </div>

                          <h3 className="mt-4 font-display text-2xl uppercase tracking-wide text-[var(--text)]">
                            {entry.title}
                          </h3>

                          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                            {entry.note}
                          </p>

                          <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                            <span>Spotlight 0{idx + 1}</span>
                            <span
                              className="h-1.5 w-8 rounded-full transition-all duration-300 group-hover:w-12"
                              style={{
                                background: `linear-gradient(90deg, ${palette.accent}, ${palette.accentSecondary})`,
                              }}
                            />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Chapter Footer / Up Next Link */}
              <div className="relative z-10 mx-auto w-full max-w-7xl pt-12 mt-12 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
                  End of Chapter {phase.chapter} · {phase.label}
                </span>

                {nextPhase ? (
                  <button
                    type="button"
                    onClick={() =>
                      scrollTo(`#phase-${nextPhase.phase}`, -48)
                    }
                    className="group inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[var(--text)] transition-colors hover:border-[var(--accent)] cursor-pointer"
                  >
                    <span>
                      Up next → Chapter {nextPhase.chapter} ({nextPhase.label})
                    </span>
                    <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)] transition-transform group-hover:translate-y-0.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollTo("#hero", 0)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[var(--text)] transition-colors hover:border-[var(--accent)] cursor-pointer"
                  >
                    <span>Back to Sacred Timeline Origin ↑</span>
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
