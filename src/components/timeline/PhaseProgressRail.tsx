"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const PHASES = [
  { num: 1, label: "Phase 1", color: "#c83e37" },
  { num: 2, label: "Phase 2", color: "#3b82c4" },
  { num: 3, label: "Phase 3", color: "#8b5cf6" },
  { num: 4, label: "Phase 4", color: "#14b8a6" },
  { num: 5, label: "Phase 5", color: "#d97724" },
  { num: 6, label: "Phase 6", color: "#db2777" },
];

export function PhaseProgressRail() {
  const [activePhase, setActivePhase] = useState(1);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const triggers = PHASES.map((p) => {
      const el = document.querySelector(`#timeline-phase-${p.num}`);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: "top 55%",
        end: "bottom 45%",
        onEnter: () => setActivePhase(p.num),
        onEnterBack: () => setActivePhase(p.num),
      });
    }).filter((t): t is ScrollTrigger => Boolean(t));

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, []);

  return (
    <aside
      aria-label="Phase progress rail"
      className="fixed right-4 xl:right-7 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-end gap-2"
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 p-2 backdrop-blur-xl flex flex-col gap-1.5">
        {PHASES.map((p) => {
          const isCurrent = activePhase === p.num;
          return (
            <button
              key={p.num}
              type="button"
              onClick={() => scrollTo(`#timeline-phase-${p.num}`, -64)}
              aria-label={`Jump to ${p.label}`}
              aria-current={isCurrent ? "step" : undefined}
              className="group flex items-center gap-2 rounded-lg px-1.5 py-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <span
                className={`font-mono text-[10px] uppercase tracking-wider transition-opacity ${
                  isCurrent
                    ? "opacity-100 text-[var(--text)]"
                    : "opacity-0 group-hover:opacity-80 text-[var(--muted)]"
                }`}
              >
                0{p.num}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isCurrent ? "h-5 w-1.5" : "h-1.5 w-1.5 opacity-45 group-hover:opacity-90"
                }`}
                style={{ backgroundColor: p.color }}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
