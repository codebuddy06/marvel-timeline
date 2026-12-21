"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

interface RailStop {
  id: string;
  selector: string;
  short: string;
  label: string;
  color: string;
  dividerBefore?: boolean;
}

const RAIL_STOPS: RailStop[] = [
  { id: "hero", selector: "#hero", short: "TOP", label: "Hero", color: "#e5e7eb" },
  {
    id: "scrubber",
    selector: "#timeline-scrubber",
    short: "BAR",
    label: "Scrubber",
    color: "#94a3b8",
  },
  {
    id: "phase-1",
    selector: "#timeline-phase-1",
    short: "01",
    label: "Phase 1",
    color: "#c83e37",
    dividerBefore: true,
  },
  {
    id: "phase-2",
    selector: "#timeline-phase-2",
    short: "02",
    label: "Phase 2",
    color: "#3b82c4",
  },
  {
    id: "phase-3",
    selector: "#timeline-phase-3",
    short: "03",
    label: "Phase 3",
    color: "#8b5cf6",
  },
  {
    id: "phase-4",
    selector: "#timeline-phase-4",
    short: "04",
    label: "Phase 4",
    color: "#14b8a6",
  },
  {
    id: "phase-5",
    selector: "#timeline-phase-5",
    short: "05",
    label: "Phase 5",
    color: "#d97724",
  },
  {
    id: "phase-6",
    selector: "#timeline-phase-6",
    short: "06",
    label: "Phase 6",
    color: "#db2777",
  },
  {
    id: "xmen",
    selector: "#xmen-universe",
    short: "X",
    label: "X-Men",
    color: "#facc15",
  },
  {
    id: "doomsday",
    selector: "#road-to-doomsday",
    short: "WARS",
    label: "Secret Wars",
    color: "#db2777",
    dividerBefore: true,
  },
  {
    id: "ratings",
    selector: "#my-ratings",
    short: "RATE",
    label: "Ratings",
    color: "#f59e0b",
  },
  {
    id: "tier-list",
    selector: "#fan-extras",
    short: "TIER",
    label: "Tier List",
    color: "#38bdf8",
  },
  {
    id: "faq",
    selector: "#faq-section",
    short: "FAQ",
    label: "FAQ",
    color: "#a78bfa",
  },
];

export function PhaseProgressRail() {
  const [activeId, setActiveId] = useState<string>("hero");
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const triggers = RAIL_STOPS.map((stop) => {
      const el = document.querySelector(stop.selector);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: "top 55%",
        end: "bottom 45%",
        onEnter: () => setActiveId(stop.id),
        onEnterBack: () => setActiveId(stop.id),
      });
    }).filter((t): t is ScrollTrigger => Boolean(t));

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, []);

  return (
    <aside
      aria-label="Page section and phase navigation rail"
      className="group/rail fixed right-4 xl:right-7 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-end"
    >
      <nav className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-2.5 flex flex-col gap-1 shadow-[0_12px_30px_-10px_rgba(15,23,42,0.18)]">
        {RAIL_STOPS.map((stop) => {
          const isCurrent = activeId === stop.id;
          return (
            <div key={stop.id} className="flex flex-col items-end">
              {stop.dividerBefore && (
                <div
                  aria-hidden="true"
                  className="my-1 h-px w-4 bg-[var(--border)] mr-1"
                />
              )}
              <button
                type="button"
                onClick={() => scrollTo(stop.selector, -72)}
                aria-label={`Jump to ${stop.label}`}
                aria-current={isCurrent ? "step" : undefined}
                className="group flex items-center justify-end gap-2 rounded-lg px-1.5 py-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {/* Shows compact tag when idle, full topic name when hovering the rail */}
                <span
                  className={`text-right font-mono text-[10px] leading-none transition-all duration-200 whitespace-nowrap ${
                    isCurrent
                      ? "text-[var(--text)] opacity-100"
                      : "text-[var(--muted)] opacity-0 w-0 overflow-hidden group-hover/rail:w-auto group-hover/rail:opacity-80 group-hover:opacity-100 group-hover:text-[var(--text)]"
                  }`}
                >
                  <span className="group-hover/rail:hidden">{stop.short}</span>
                  <span className="hidden group-hover/rail:inline">
                    {stop.label}
                  </span>
                </span>

                <span
                  className={`block shrink-0 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? "h-4 w-1.5"
                      : "h-1.5 w-1.5 opacity-50 group-hover:opacity-95 group-hover:scale-125"
                  }`}
                  style={{ backgroundColor: stop.color }}
                />
              </button>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
