"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

interface RailStop {
  id: string;
  selector: string;
  altSelector?: string;
  short: string;
  label: string;
  color: string;
  dividerBefore?: boolean;
}

const RAIL_STOPS: RailStop[] = [
  { id: "hero", selector: "#hero", short: "TOP", label: "Hero", color: "#94a3b8" },
  {
    id: "scrubber",
    selector: "#timeline-scrubber",
    short: "BAR",
    label: "Scrubber",
    color: "#64748b",
  },
  {
    id: "phase-1",
    selector: "#timeline-phase-1",
    altSelector: "#timeline-era-1",
    short: "01",
    label: "Phase 1",
    color: "#c83e37",
    dividerBefore: true,
  },
  {
    id: "phase-2",
    selector: "#timeline-phase-2",
    altSelector: "#timeline-era-2",
    short: "02",
    label: "Phase 2",
    color: "#3b82c4",
  },
  {
    id: "phase-3",
    selector: "#timeline-phase-3",
    altSelector: "#timeline-era-3",
    short: "03",
    label: "Phase 3",
    color: "#8b5cf6",
  },
  {
    id: "phase-4",
    selector: "#timeline-phase-4",
    altSelector: "#timeline-era-4",
    short: "04",
    label: "Phase 4",
    color: "#14b8a6",
  },
  {
    id: "phase-5",
    selector: "#timeline-phase-5",
    altSelector: "#timeline-era-5",
    short: "05",
    label: "Phase 5",
    color: "#d97724",
  },
  {
    id: "phase-6",
    selector: "#timeline-phase-6",
    altSelector: "#timeline-era-6",
    short: "06",
    label: "Phase 6",
    color: "#db2777",
  },
  {
    id: "xmen",
    selector: "#xmen-universe",
    short: "X",
    label: "X-Men",
    color: "#eab308",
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

const HERO_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 14,
  mass: 0.65,
};

const WAVE_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 26,
  mass: 0.6,
};

function findStopElement(stop: RailStop): Element | null {
  return (
    document.querySelector(stop.selector) ??
    (stop.altSelector ? document.querySelector(stop.altSelector) : null)
  );
}

function resolveTargetSelector(stop: RailStop): string {
  if (document.querySelector(stop.selector)) return stop.selector;
  if (stop.altSelector && document.querySelector(stop.altSelector)) {
    return stop.altSelector;
  }
  return "#sacred-timeline";
}

export function PhaseProgressRail() {
  const [activeId, setActiveId] = useState<string>("hero");
  const [hoverFloatIndex, setHoverFloatIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [pointerMode, setPointerMode] = useState<"hover" | "scrub" | null>(null);
  const [scrollPop, setScrollPop] = useState(false);

  const { scrollTo, prefersReducedMotion, isProgrammaticScrollRef } =
    useSmoothScroll();
  const orderMode = useWatchStore((s) => s.orderMode);

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stopTopsRef = useRef<Array<{ id: string; docTop: number }>>([]);
  const scrollPopTimerRef = useRef<number | null>(null);
  const activeIdRef = useRef<string>("hero");
  const hasInitializedRef = useRef(false);
  const lastScrubIdxRef = useRef<number | null>(null);
  const touchActiveRef = useRef(false);

  const triggerScrollPop = useCallback(() => {
    setScrollPop(true);
    if (scrollPopTimerRef.current !== null) {
      window.clearTimeout(scrollPopTimerRef.current);
    }
    scrollPopTimerRef.current = window.setTimeout(() => {
      setScrollPop(false);
      scrollPopTimerRef.current = null;
    }, 1150);
  }, []);

  useEffect(() => {
    let scrollRafId = 0;
    let measureRafId = 0;

    const measureStopTops = () => {
      measureRafId = 0;
      const scrollY = window.scrollY;
      const measured: Array<{ id: string; docTop: number }> = [];
      for (const stop of RAIL_STOPS) {
        const el = findStopElement(stop);
        if (!el) continue;
        measured.push({
          id: stop.id,
          docTop: el.getBoundingClientRect().top + scrollY,
        });
      }
      stopTopsRef.current = measured;
    };

    const updateActiveFromScroll = (force = false) => {
      scrollRafId = 0;
      if (!force && isProgrammaticScrollRef.current) return;
      if (stopTopsRef.current.length === 0) {
        measureStopTops();
      }
      const threshold = window.scrollY + window.innerHeight * 0.48;
      let nextId = RAIL_STOPS[0].id;

      for (const entry of stopTopsRef.current) {
        if (entry.docTop <= threshold) {
          nextId = entry.id;
        }
      }

      if (activeIdRef.current !== nextId) {
        activeIdRef.current = nextId;
        setActiveId(nextId);
        if (hasInitializedRef.current) {
          triggerScrollPop();
        }
      }
      hasInitializedRef.current = true;
    };

    const scheduleScrollCheck = () => {
      if (isProgrammaticScrollRef.current || scrollRafId !== 0) return;
      scrollRafId = window.requestAnimationFrame(() =>
        updateActiveFromScroll(false)
      );
    };

    const scheduleMeasure = () => {
      if (isProgrammaticScrollRef.current || measureRafId !== 0) return;
      measureRafId = window.requestAnimationFrame(() => {
        measureStopTops();
        updateActiveFromScroll(false);
      });
    };

    const onJumpEnd = () => {
      if (stopTopsRef.current.length === 0) measureStopTops();
      updateActiveFromScroll(true);
    };

    measureStopTops();
    updateActiveFromScroll(true);

    window.addEventListener("scroll", scheduleScrollCheck, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("multiverse:scroll-jump-end", onJumpEnd);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleMeasure)
        : null;
    ro?.observe(document.body);

    return () => {
      if (scrollRafId !== 0) window.cancelAnimationFrame(scrollRafId);
      if (measureRafId !== 0) window.cancelAnimationFrame(measureRafId);
      ro?.disconnect();
      window.removeEventListener("scroll", scheduleScrollCheck);
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("multiverse:scroll-jump-end", onJumpEnd);
    };
  }, [orderMode, triggerScrollPop, isProgrammaticScrollRef]);

  useEffect(() => {
    return () => {
      if (scrollPopTimerRef.current !== null) {
        window.clearTimeout(scrollPopTimerRef.current);
      }
    };
  }, []);

  const computeFloatIndex = useCallback((clientY: number): number | null => {
    const centers = RAIL_STOPS.map((_, idx) => {
      const el = itemRefs.current[idx];
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return rect.top + rect.height / 2;
    }).filter((c): c is number => c !== null);

    if (centers.length === 0) return null;
    if (clientY <= centers[0]) return 0;
    const lastIdx = centers.length - 1;
    if (clientY >= centers[lastIdx]) return lastIdx;

    for (let i = 0; i < lastIdx; i++) {
      const c1 = centers[i];
      const c2 = centers[i + 1];
      if (clientY >= c1 && clientY <= c2) {
        const span = Math.max(1, c2 - c1);
        return i + (clientY - c1) / span;
      }
    }
    return lastIdx;
  }, []);

  const updateHoverFloat = useCallback((rawFloat: number | null) => {
    if (rawFloat === null) {
      setHoverFloatIndex(null);
      return;
    }
    setHoverFloatIndex((prev) =>
      prev !== null && Math.abs(prev - rawFloat) < 0.04 ? prev : rawFloat
    );
  }, []);

  const jumpToStop = useCallback(
    (stop: RailStop) => {
      activeIdRef.current = stop.id;
      setActiveId(stop.id);
      triggerScrollPop();
      scrollTo(resolveTargetSelector(stop), -72);
    },
    [scrollTo, triggerScrollPop]
  );

  const handleNavPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const raw = computeFloatIndex(e.clientY);
    if (raw === null) return;

    if (e.pointerType === "touch") {
      if (!touchActiveRef.current) return;
      setPointerMode("scrub");
      updateHoverFloat(raw);
      const nearest = Math.max(0, Math.min(RAIL_STOPS.length - 1, Math.round(raw)));
      if (lastScrubIdxRef.current !== nearest) {
        lastScrubIdxRef.current = nearest;
        jumpToStop(RAIL_STOPS[nearest]);
      }
      return;
    }

    setPointerMode("hover");
    updateHoverFloat(raw);
  };

  const handleNavPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") return;
    touchActiveRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback if pointer capture is unavailable
    }
    const raw = computeFloatIndex(e.clientY);
    if (raw === null) return;
    setPointerMode("scrub");
    updateHoverFloat(raw);
    const nearest = Math.max(0, Math.min(RAIL_STOPS.length - 1, Math.round(raw)));
    lastScrubIdxRef.current = nearest;
    jumpToStop(RAIL_STOPS[nearest]);
  };

  const handleNavPointerUpOrCancel = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") return;
    touchActiveRef.current = false;
    lastScrubIdxRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    setPointerMode(null);
    setHoverFloatIndex(null);
  };

  const handleNavPointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    setPointerMode(null);
    setHoverFloatIndex(null);
  };

  const activeIndex = Math.max(
    0,
    RAIL_STOPS.findIndex((s) => s.id === activeId)
  );
  const interactiveFloat = hoverFloatIndex ?? focusedIndex;
  const isPointerActive = interactiveFloat !== null;
  const isRailExpanded = pointerMode === "hover" || focusedIndex !== null;
  const focalFloat = interactiveFloat ?? activeIndex;
  const heroIndex =
    interactiveFloat !== null
      ? Math.max(0, Math.min(RAIL_STOPS.length - 1, Math.round(interactiveFloat)))
      : activeIndex;
  const waveActive = isPointerActive || scrollPop;
  const showPopoutBubble =
    pointerMode === "scrub" || (scrollPop && !isRailExpanded);

  return (
    <aside
      aria-label="Page section and phase navigation rail"
      className="group/rail fixed right-1.5 sm:right-3 lg:right-4 xl:right-7 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end select-none"
    >
      <nav
        onPointerMove={handleNavPointerMove}
        onPointerDown={handleNavPointerDown}
        onPointerUp={handleNavPointerUpOrCancel}
        onPointerCancel={handleNavPointerUpOrCancel}
        onPointerLeave={handleNavPointerLeave}
        className="overflow-visible touch-none lg:touch-auto rounded-full lg:rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] px-1 py-2 lg:px-2 lg:py-2.5 flex flex-col gap-0.5 lg:gap-1 shadow-[0_12px_30px_-10px_rgba(15,23,42,0.22)]"
      >
        {RAIL_STOPS.map((stop, idx) => {
          const isCurrent = activeId === stop.id;
          const dist = Math.abs(idx - focalFloat);
          const gauss = Math.exp(-(dist * dist) / (2 * 1.65 * 1.65));
          const isHero = idx === heroIndex && waveActive;

          let targetX = 0;
          let targetY = 0;
          let targetScale = 1;

          if (!prefersReducedMotion) {
            if (isPointerActive) {
              targetX = -(gauss * 15 + (isHero ? 9 : 0));
              targetY = isHero ? -5 : Math.sign(idx - focalFloat) * gauss * 4;
              targetScale = isHero ? 1.16 : 1 + gauss * 0.05;
            } else if (scrollPop) {
              targetX = -(gauss * 11 + (isHero ? 8 : 0));
              targetY = isHero ? -5 : Math.sign(idx - focalFloat) * gauss * 3.5;
              targetScale = isHero ? 1.14 : 1 + gauss * 0.04;
            } else {
              targetX = -(gauss * 2.5);
            }
          }

          return (
            <div key={stop.id} className="flex flex-col items-end">
              {stop.dividerBefore && (
                <div
                  aria-hidden="true"
                  className="my-1 h-px w-2.5 lg:w-4 bg-[var(--border)] mr-1"
                />
              )}

              <motion.button
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => jumpToStop(stop)}
                onFocus={() => setFocusedIndex(idx)}
                onBlur={() => setFocusedIndex((prev) => (prev === idx ? null : prev))}
                aria-label={`Jump to ${stop.label}`}
                aria-current={isCurrent ? "step" : undefined}
                animate={{
                  x: targetX,
                  y: targetY,
                  scale: targetScale,
                }}
                transition={isHero ? HERO_SPRING : WAVE_SPRING}
                style={
                  isHero && isRailExpanded
                    ? {
                        borderColor: `${stop.color}75`,
                        boxShadow: `0 10px 24px -6px ${stop.color}52, 0 4px 12px -4px rgba(0,0,0,0.22)`,
                      }
                    : undefined
                }
                className={`overflow-visible relative group flex items-center justify-end gap-2 rounded-full lg:rounded-lg px-1.5 py-1 lg:py-0.5 cursor-pointer border border-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors duration-150 ${
                  isHero ? "z-20" : "z-10"
                } ${
                  isHero && isRailExpanded
                    ? "bg-[var(--surface-elevated)] px-2.5 py-1"
                    : ""
                }`}
              >
                <AnimatePresence>
                  {showPopoutBubble && idx === heroIndex && (
                    <motion.span
                      key={`bubble-${stop.id}`}
                      aria-hidden="true"
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: 14, scale: 0.78 }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 1, x: 0, scale: 1 }
                      }
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: 10, scale: 0.84 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.14 }
                          : { type: "spring", stiffness: 500, damping: 22 }
                      }
                      style={{
                        borderColor: `${stop.color}88`,
                        boxShadow: `0 10px 26px -6px ${stop.color}55, 0 4px 12px -4px rgba(0,0,0,0.28)`,
                      }}
                      className="pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 z-30 flex items-center gap-2 rounded-full border bg-[var(--surface-elevated)] px-3 py-1 whitespace-nowrap"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: stop.color,
                          boxShadow: `0 0 10px ${stop.color}`,
                        }}
                      />
                      <span
                        className="lg:hidden font-mono text-[11px] font-bold tracking-tight"
                        style={{ color: stop.color }}
                      >
                        {stop.short}
                      </span>
                      <span className="lg:hidden h-3 w-px bg-[var(--border)]" />
                      <span className="text-xs font-semibold text-[var(--text)]">
                        {stop.label}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Desktop label: compact tag when idle, full topic names on rail hover */}
                <span
                  className={`hidden lg:inline-block text-right font-mono text-[10px] leading-none transition-all duration-150 whitespace-nowrap ${
                    isHero
                      ? "text-[var(--text)] font-bold opacity-100 text-[11px]"
                      : isCurrent
                        ? "text-[var(--text)] opacity-100"
                        : isRailExpanded
                          ? "text-[var(--muted)] opacity-85"
                          : "text-[var(--muted)] opacity-0 w-0 overflow-hidden"
                  }`}
                >
                  {isRailExpanded ? stop.label : stop.short}
                </span>

                {/* Indicator dot / main-character pill with jump hop */}
                <span className="relative flex items-center justify-center shrink-0">
                  {isHero && !prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.7, opacity: 0.7 }}
                      animate={{ scale: 2.2, opacity: 0 }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                      style={{ backgroundColor: stop.color }}
                      className="pointer-events-none absolute inset-0 rounded-full"
                    />
                  )}
                  <motion.span
                    key={isHero && !prefersReducedMotion ? "hero-hop" : "rest"}
                    initial={
                      isHero && !prefersReducedMotion
                        ? { y: 3, scale: 0.9 }
                        : false
                    }
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : isHero
                          ? { y: [3, -7, 0], scale: [0.9, 1.48, 1.32] }
                          : { y: 0, scale: waveActive ? 1 + gauss * 0.25 : 1 }
                    }
                    transition={
                      isHero && !prefersReducedMotion
                        ? { duration: 0.38, times: [0, 0.42, 1], ease: [0.22, 1, 0.36, 1] }
                        : WAVE_SPRING
                    }
                    className={`block shrink-0 rounded-full transition-[width,height,opacity,box-shadow] duration-200 ${
                      isHero
                        ? "h-4 lg:h-4 w-1.5"
                        : isCurrent
                          ? "h-3.5 lg:h-4 w-1.5"
                          : waveActive && gauss > 0.35
                            ? "h-2 w-2 opacity-90"
                            : "h-1.5 w-1.5 opacity-55"
                    }`}
                    style={{
                      backgroundColor: stop.color,
                      boxShadow: isHero
                        ? `0 0 12px ${stop.color}`
                        : isCurrent
                          ? `0 0 8px ${stop.color}70`
                          : undefined,
                    }}
                  />
                </span>
              </motion.button>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
