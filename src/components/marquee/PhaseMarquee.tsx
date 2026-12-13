"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { MARQUEE_ITEMS } from "@/lib/phases";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

export function PhaseMarquee() {
  const trackOneRef = useRef<HTMLDivElement>(null);
  const trackTwoRef = useRef<HTMLDivElement>(null);
  const { velocityRef, prefersReducedMotion } = useSmoothScroll();

  useEffect(() => {
    if (prefersReducedMotion) return;

    let offsetOne = 0;
    let offsetTwo = -50;
    let hovered = false;

    const elOne = trackOneRef.current;
    const elTwo = trackTwoRef.current;
    if (!elOne || !elTwo) return;

    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };

    elOne.addEventListener("pointerenter", onEnter);
    elOne.addEventListener("pointerleave", onLeave);
    elTwo.addEventListener("pointerenter", onEnter);
    elTwo.addEventListener("pointerleave", onLeave);

    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(deltaTime, 48) / 1000;
      const scrollBoost = Math.min(Math.abs(velocityRef.current) * 0.65, 14);
      const direction = velocityRef.current < -0.5 ? -1 : 1;
      const speed = (hovered ? 1.2 : 4.2 + scrollBoost) * direction;

      offsetOne -= speed * dt;
      offsetTwo += speed * 0.85 * dt;

      if (offsetOne <= -50) offsetOne += 50;
      if (offsetOne > 0) offsetOne -= 50;
      if (offsetTwo >= 0) offsetTwo -= 50;
      if (offsetTwo < -50) offsetTwo += 50;

      elOne.style.transform = `translate3d(${offsetOne}%, 0, 0)`;
      elTwo.style.transform = `translate3d(${offsetTwo}%, 0, 0)`;
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      elOne.removeEventListener("pointerenter", onEnter);
      elOne.removeEventListener("pointerleave", onLeave);
      elTwo.removeEventListener("pointerenter", onEnter);
      elTwo.removeEventListener("pointerleave", onLeave);
    };
  }, [velocityRef, prefersReducedMotion]);

  const doubled = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <section
      id="marquee-band"
      aria-label="MCU Saga Ticker"
      className="relative overflow-hidden border-y border-[var(--border)] bg-[var(--surface)] py-7 backdrop-blur-md"
    >
      <div className="space-y-4">
        <div className="overflow-hidden whitespace-nowrap">
          <div
            ref={trackOneRef}
            className="inline-flex items-center gap-6 will-change-transform"
          >
            {doubled.map((item, idx) => (
              <div
                key={`row1-${item.title}-${idx}`}
                className="inline-flex items-center gap-4 pr-2"
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                  PH.0{item.phase}
                </span>
                <span className="font-display text-2xl sm:text-4xl uppercase tracking-wide text-[var(--text)]">
                  {item.title}
                </span>
                <span className="font-mono text-xs text-[var(--muted)]">
                  ({item.year})
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] opacity-60"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden whitespace-nowrap opacity-70">
          <div
            ref={trackTwoRef}
            className="inline-flex items-center gap-6 will-change-transform"
          >
            {[...doubled].reverse().map((item, idx) => (
              <div
                key={`row2-${item.title}-${idx}`}
                className="inline-flex items-center gap-4 pr-2"
              >
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--muted)]">
                  {item.year}
                </span>
                <span className="font-display text-xl sm:text-3xl uppercase tracking-wider text-transparent [-webkit-text-stroke:1px_var(--muted)]">
                  {item.title}
                </span>
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent)]">
                  Phase {item.phase}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
