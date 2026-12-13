"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Compass, Route, ShieldCheck, Users } from "lucide-react";
import { ORDER_MODE_PREVIEWS } from "@/lib/phases";
import { useWatchStore, type OrderMode } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const MODE_ICONS: Record<OrderMode, typeof Compass> = {
  release: Compass,
  chronological: Route,
  essential: ShieldCheck,
  character: Users,
};

export function OrderModesPreview() {
  const sectionRef = useRef<HTMLElement>(null);
  const orderMode = useWatchStore((s) => s.orderMode);
  const setOrderMode = useWatchStore((s) => s.setOrderMode);
  const { scrollTo, prefersReducedMotion } = useSmoothScroll();

  const active =
    ORDER_MODE_PREVIEWS.find((m) => m.id === orderMode) ??
    ORDER_MODE_PREVIEWS[0];

  useEffect(() => {
    if (!sectionRef.current || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".order-reveal", {
        y: 36,
        opacity: 0,
        duration: 0.85,
        stagger: 0.08,
        ease: "expo.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 78%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      id="order-modes"
      ref={sectionRef}
      className="relative mx-auto w-full max-w-7xl px-5 sm:px-10 py-24 sm:py-32"
    >
      <div className="order-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
            Sacred Timeline Routing
          </p>
          <h2 className="mt-2 font-display text-4xl sm:text-6xl uppercase tracking-tight text-[var(--text)]">
            Four Ways To Watch
          </h2>
        </div>
        <p className="max-w-lg text-sm sm:text-base leading-relaxed text-[var(--muted)]">
          Choose how you want to traverse the Multiverse. Your active routing
          mode stays synced across the timeline scrubber, next-up HUD, and
          Doomsday planner.
        </p>
      </div>

      {/* Mode selector tabs */}
      <div
        role="tablist"
        aria-label="Watch order modes"
        className="order-reveal grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8"
      >
        {ORDER_MODE_PREVIEWS.map((mode) => {
          const Icon = MODE_ICONS[mode.id];
          const isSelected = mode.id === orderMode;
          return (
            <button
              key={mode.id}
              role="tab"
              type="button"
              aria-selected={isSelected}
              onClick={() => setOrderMode(mode.id)}
              className={`relative rounded-2xl border p-4 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isSelected
                  ? "border-[var(--accent)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="order-mode-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 -z-10 rounded-2xl bg-[var(--surface-elevated)] shadow-[0_0_26px_-8px_var(--glow)]"
                />
              )}
              <div className="flex items-center justify-between gap-2">
                <Icon
                  className={`h-4 w-4 ${
                    isSelected ? "text-[var(--accent)]" : "text-[var(--muted)]"
                  }`}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  {mode.badge}
                </span>
              </div>
              <p className="mt-3 font-display text-xl uppercase tracking-wide text-[var(--text)]">
                {mode.name}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Mode Detail Card */}
      <motion.div
        key={active.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="order-reveal relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 backdrop-blur-xl"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full blur-[90px] opacity-35"
          style={{ backgroundColor: "var(--accent)" }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
              {active.badge}
            </span>
            <h3 className="font-display text-3xl sm:text-4xl uppercase text-[var(--text)]">
              {active.name}
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--muted)]">
              {active.description}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <span className="font-mono text-xs text-[var(--text)]">
                Best for:{" "}
                <span className="text-[var(--accent)]">{active.bestFor}</span>
              </span>
              <button
                type="button"
                onClick={() => scrollTo("#phase-1", -64)}
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <span>Explore Chapters</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {active.sampleSequence.map((entry) => (
              <div
                key={`${active.id}-${entry.step}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex items-start gap-3.5"
              >
                <span className="font-display text-2xl leading-none text-[var(--accent)]">
                  {entry.step}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {entry.title}
                  </p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    {entry.meta}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
