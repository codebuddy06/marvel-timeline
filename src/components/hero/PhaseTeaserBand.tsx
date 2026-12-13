"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PHASE_THEMES } from "@/lib/phases";
import { useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

export function PhaseTeaserBand() {
  const containerRef = useRef<HTMLElement>(null);
  const theme = useWatchStore((s) => s.theme);
  const { prefersReducedMotion } = useSmoothScroll();

  useEffect(() => {
    if (!containerRef.current || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".phase-card", {
        y: 36,
        opacity: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: "expo.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 80%",
          once: true,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      id="chapters-preview"
      ref={containerRef}
      className="mx-auto w-full max-w-7xl px-5 sm:px-10 py-20 sm:py-28"
    >
      <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
            Six Reactive Chapters
          </p>
          <h2 className="mt-2 font-display text-4xl sm:text-6xl uppercase tracking-tight text-[var(--text)]">
            The Phase Spectrum
          </h2>
        </div>
        <p className="max-w-md text-sm text-[var(--muted)]">
          Every phase shifts the atmosphere, accent aura, and timeline glow as
          you scroll from Tony Stark&apos;s cave to the Multiverse collisions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {PHASE_THEMES.map((phase) => {
          const palette = theme === "dark-cosmic" ? phase.dark : phase.bright;
          return (
            <article
              key={phase.phase}
              className="phase-card group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
              style={{
                boxShadow: `0 18px 40px -22px ${palette.glow}`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-2xl opacity-45 transition-opacity duration-500 group-hover:opacity-75"
                style={{ backgroundColor: palette.accent }}
              />

              <div className="relative z-10 flex items-center justify-between font-mono text-xs uppercase tracking-[0.18em]">
                <span style={{ color: palette.accent }}>
                  Chapter {phase.chapter}
                </span>
                <span className="text-[var(--muted)]">{phase.years}</span>
              </div>

              <h3 className="relative z-10 mt-5 font-display text-3xl uppercase text-[var(--text)]">
                {phase.label}
              </h3>

              <p className="relative z-10 mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {phase.tagline}
              </p>

              <div className="relative z-10 mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                <span>{phase.saga}</span>
                <span
                  className="h-2.5 w-8 rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${palette.accent}, ${palette.accentSecondary})`,
                  }}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
