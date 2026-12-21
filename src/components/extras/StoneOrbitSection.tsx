"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Download, RotateCcw, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import {
  STONES_DATA,
  getStoneState,
  resolveStoneKeyAppearance,
} from "../../../data/stones";
import { StoneOrbitCanvas } from "@/components/extras/StoneOrbitCanvas";
import { useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { playUiSound } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

interface StoneOrbitSectionProps {
  catalog: EnrichedMcuTitle[];
}

export function StoneOrbitSection({ catalog }: StoneOrbitSectionProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const progressById = useWatchStore((s) => s.progressById);
  const snappedIds = useWatchStore((s) => s.snappedIds);
  const setSnappedIds = useWatchStore((s) => s.setSnappedIds);
  const soundEnabled = useWatchStore((s) => s.soundEnabled);
  const { prefersReducedMotion } = useSmoothScroll();

  const sectionRef = useRef<HTMLElement>(null);
  const pinTargetRef = useRef<HTMLDivElement>(null);
  const parallaxTextRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const scrollProgressRef = useRef(0);

  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);

  // Hold-to-snap state (1s ring fill)
  const [snapHoldProgress, setSnapHoldProgress] = useState(0);
  const snapHoldRafRef = useRef<number | null>(null);
  const snapHoldStartRef = useRef<number | null>(null);

  const isMobile = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(max-width: 767px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false
  );

  const mainTitles = useMemo(
    () => catalog.filter((t) => !t.isLegacy && !t.isXMen),
    [catalog]
  );

  const stoneItems = useMemo(() => {
    return STONES_DATA.map((stone) => ({
      stone,
      state: mounted
        ? getStoneState(stone.id, catalog, progressById)
        : {
            status: "locked" as const,
            current: 0,
            target: 1,
            countingTitleIds: [],
          },
      keyAppearanceTitle: resolveStoneKeyAppearance(stone, catalog),
    }));
  }, [catalog, mounted, progressById]);

  const unlockedCount = useMemo(
    () => stoneItems.filter((i) => i.state.status === "unlocked").length,
    [stoneItems]
  );

  const passportStats = useMemo(() => {
    const watched = mainTitles.filter(
      (t) => mounted && progressById[t.id]?.watched
    );
    const hours = Math.round(
      watched.reduce((sum, t) => sum + t.runtimeMin, 0) / 60
    );
    const topRated = [...mainTitles]
      .filter((t) => mounted && progressById[t.id]?.rating !== null)
      .sort(
        (a, b) =>
          (progressById[b.id]?.rating ?? 0) - (progressById[a.id]?.rating ?? 0)
      )
      .slice(0, 3);
    const nextUnwatched = mainTitles.find(
      (t) => !(mounted && progressById[t.id]?.watched)
    );
    return {
      watchedCount: watched.length,
      totalCount: mainTitles.length,
      hours,
      topRated,
      currentPhase: nextUnwatched ? `Phase 0${nextUnwatched.phase}` : "Complete",
      stonesCount: unlockedCount,
    };
  }, [mainTitles, mounted, progressById, unlockedCount]);

  // Track visibility so Canvas pauses rendering when offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setIsVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // GSAP ScrollTrigger pin + scrub 0.6 + 6-stop snap (1/5)
  useEffect(() => {
    if (!sectionRef.current || !pinTargetRef.current || prefersReducedMotion) {
      return;
    }

    const pinDistance = isMobile ? "+=250%" : "+=500%";
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: pinTargetRef.current,
        start: "top top",
        end: pinDistance,
        pin: true,
        scrub: 0.6,
        snap: {
          snapTo: 1 / 5,
          duration: { min: 0.25, max: 0.55 },
          ease: "power2.out",
        },
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          const idx = Math.min(5, Math.max(0, Math.round(self.progress * 5)));
          setFocusedIndex(idx);

          if (parallaxTextRef.current) {
            gsap.set(parallaxTextRef.current, {
              x: (0.5 - self.progress) * 80,
            });
          }
        },
      });
      scrollTriggerRef.current = st;
    }, sectionRef);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [isMobile, prefersReducedMotion]);

  const jumpToStone = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(5, index));
      setFocusedIndex(clamped);
      scrollProgressRef.current = clamped / 5;

      const st = scrollTriggerRef.current;
      if (st && !prefersReducedMotion) {
        const targetScroll = st.start + (st.end - st.start) * (clamped / 5);
        window.scrollTo({ top: targetScroll, behavior: "smooth" });
      }
    },
    [prefersReducedMotion]
  );

  const handleSwipeStep = useCallback(
    (delta: number) => {
      jumpToStone(focusedIndex + delta);
    },
    [focusedIndex, jumpToStone]
  );

  // Snap action
  const executeSnap = useCallback(() => {
    if (snappedIds.length > 0) {
      setSnappedIds([]);
      playUiSound("watch", soundEnabled);
      return;
    }
    const unwatched = mainTitles
      .filter((t) => !progressById[t.id]?.watched)
      .map((t) => t.id);
    const half = unwatched.filter((_, idx) => idx % 2 === 0);
    setSnappedIds(half);
    playUiSound("snap", soundEnabled);
  }, [snappedIds.length, setSnappedIds, soundEnabled, mainTitles, progressById]);

  const cancelSnapHold = useCallback(() => {
    if (snapHoldRafRef.current !== null) {
      window.cancelAnimationFrame(snapHoldRafRef.current);
      snapHoldRafRef.current = null;
    }
    snapHoldStartRef.current = null;
    setSnapHoldProgress(0);
  }, []);

  const startSnapHold = useCallback(() => {
    if (snappedIds.length > 0) {
      executeSnap();
      return;
    }
    cancelSnapHold();
    snapHoldStartRef.current = performance.now();
    const step = (now: number) => {
      if (snapHoldStartRef.current === null) return;
      const elapsed = now - snapHoldStartRef.current;
      const pct = Math.min(1, elapsed / 1000);
      setSnapHoldProgress(pct);
      if (pct >= 1) {
        snapHoldStartRef.current = null;
        snapHoldRafRef.current = null;
        setSnapHoldProgress(0);
        executeSnap();
      } else {
        snapHoldRafRef.current = window.requestAnimationFrame(step);
      }
    };
    snapHoldRafRef.current = window.requestAnimationFrame(step);
  }, [snappedIds.length, cancelSnapHold, executeSnap]);

  useEffect(() => {
    return () => {
      if (snapHoldRafRef.current !== null) {
        window.cancelAnimationFrame(snapHoldRafRef.current);
      }
    };
  }, []);

  // Passport PNG export (preserved from existing implementation)
  const exportPassportPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 500;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#08090e";
    ctx.fillRect(0, 0, 900, 500);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 860, 460);

    ctx.fillStyle = "#c83e37";
    ctx.font = "600 16px monospace";
    ctx.fillText("MULTIVERSE TIMELINE // WATCH PASSPORT", 52, 68);

    ctx.fillStyle = "#f2f0eb";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(
      `${passportStats.watchedCount} / ${passportStats.totalCount} WATCHED`,
      52,
      135
    );

    ctx.fillStyle = "#9aa4bf";
    ctx.font = "20px monospace";
    ctx.fillText(
      `${passportStats.hours} HOURS  ·  ${passportStats.currentPhase.toUpperCase()}  ·  ${passportStats.stonesCount}/6 STONES`,
      52,
      180
    );

    ctx.fillStyle = "#d4a34a";
    ctx.font = "600 15px monospace";
    ctx.fillText("TOP RATED TITLES", 52, 250);

    ctx.fillStyle = "#f2f0eb";
    ctx.font = "22px sans-serif";
    if (passportStats.topRated.length === 0) {
      ctx.fillText("No ratings logged yet", 52, 290);
    } else {
      passportStats.topRated.forEach((t, i) => {
        const r = progressById[t.id]?.rating ?? 0;
        ctx.fillText(`${i + 1}. ${t.title} — ${r}/10`, 52, 290 + i * 36);
      });
    }

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "multiverse-watch-passport.png";
    a.click();
  };

  useEffect(() => {
    if (!passportOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPassportOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [passportOpen]);

  const focusedItem = stoneItems[focusedIndex] ?? stoneItems[0];
  const { stone: activeStone, state: activeState } = focusedItem;
  const pct =
    activeState.target > 0
      ? Math.round((activeState.current / activeState.target) * 100)
      : 0;
  const allComplete = unlockedCount === 6;

  return (
    <section
      id="infinity-stones"
      ref={sectionRef}
      className="relative w-full border-t border-[var(--border)] overflow-x-clip"
    >
      <div
        ref={pinTargetRef}
        className="relative min-h-[100svh] w-full flex flex-col justify-between px-5 sm:px-10 py-14 sm:py-16 transition-[background] duration-600 ease-out"
        style={{
          background: `radial-gradient(ellipse 70% 60% at 38% 52%, ${activeStone.colour}1a 0%, transparent 72%)`,
        }}
      >
        {/* Giant faint stone name watermark behind the 3D ring */}
        <div
          ref={parallaxTextRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center overflow-hidden select-none"
        >
          <span className="font-display text-[clamp(4.5rem,17vw,15rem)] leading-none whitespace-nowrap text-[var(--text)]/[0.045]">
            {activeStone.name}
          </span>
        </div>

        {/* Section Header (solid color, sentence case, no gradient) */}
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <h2 className="font-display text-4xl sm:text-6xl text-[var(--text)] leading-[0.96]">
            Collect the stones.
          </h2>
          <p className="mt-2 max-w-xl text-base text-[var(--muted)]">
            Every film you finish powers a stone. Collect all six to earn the
            gauntlet.
          </p>
        </div>

        {/* Main Stage: Left/Center 3D Ring | Right Focused Stone Caption */}
        <div className="relative z-10 mx-auto w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 items-center gap-6 my-auto py-4">
          <div className="lg:col-span-8">
            <StoneOrbitCanvas
              items={stoneItems.map(({ stone, state }) => ({ stone, state }))}
              focusedIndex={focusedIndex}
              scrollProgressRef={scrollProgressRef}
              isVisible={isVisible}
              isMobile={isMobile}
              prefersReducedMotion={prefersReducedMotion}
              unlockedCount={unlockedCount}
              onSelectStone={jumpToStone}
              onSwipeStep={handleSwipeStep}
            />
          </div>

          {/* Right: Compact Caption for Focused Stone */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="h-3.5 w-3.5 rounded-full shrink-0 transition-colors duration-500"
                style={{
                  backgroundColor:
                    activeState.status === "locked"
                      ? "#4b5563"
                      : activeStone.colour,
                  boxShadow:
                    activeState.status === "unlocked"
                      ? `0 0 14px ${activeStone.colour}`
                      : "none",
                }}
              />
              <span className="text-sm font-medium text-[var(--muted)]">
                {activeState.status === "unlocked"
                  ? "Unlocked"
                  : activeState.status === "progress"
                    ? `In progress · ${activeState.current} of ${activeState.target}`
                    : "Locked"}
              </span>
            </div>

            <div>
              <h3 className="font-display text-3xl sm:text-5xl text-[var(--text)] leading-none">
                {activeStone.name}
              </h3>
              <p className="mt-1.5 font-serif-italic text-xl sm:text-2xl text-[var(--muted)]">
                {activeStone.container}
              </p>
            </div>

            <p className="text-base text-[var(--text)]">
              {activeStone.unlockText}
            </p>

            {/* Thin progress bar in stone colour */}
            <div className="space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: activeStone.colour,
                  }}
                />
              </div>
              <p className="font-mono text-sm text-[var(--muted)] tabular-nums">
                {activeState.current} / {activeState.target}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Controls: 6 Stone Selector Gems + Slim Gauntlet Strip */}
        <div className="relative z-10 mx-auto w-full max-w-6xl space-y-4">
          {/* Stone Selector (keyboard navigable with ArrowLeft / ArrowRight) */}
          <div
            role="tablist"
            aria-label="Select Infinity Stone"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                jumpToStone((focusedIndex + 1) % 6);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                jumpToStone((focusedIndex + 5) % 6);
              }
            }}
            className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          >
            {stoneItems.map(({ stone, state }, idx) => {
              const isActive = idx === focusedIndex;
              const isUnlocked = state.status === "unlocked";
              return (
                <button
                  key={stone.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${stone.name} (${state.status})`}
                  onClick={() => jumpToStone(idx)}
                  className={`inline-flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isActive
                      ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--text)] shadow-sm"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]/50 hover:text-[var(--text)]"
                  }`}
                >
                  <span
                    className="h-3 w-3 rotate-45 rounded-[2px] transition-transform duration-300"
                    style={{
                      backgroundColor:
                        state.status === "locked" ? "#4b5563" : stone.colour,
                      boxShadow: isUnlocked
                        ? `0 0 10px ${stone.colour}`
                        : "none",
                      transform: isActive ? "rotate(45deg) scale(1.2)" : "rotate(45deg)",
                    }}
                  />
                  <span>{stone.name.replace(" Stone", "")}</span>
                </button>
              );
            })}
          </div>

          {/* Slim Gauntlet Strip */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-[var(--surface)]/90 px-4 sm:px-6 py-3.5 transition-shadow duration-500 ${
              allComplete
                ? "ring-1 ring-amber-400/50 shadow-[0_0_32px_-8px_rgba(250,204,21,0.45)]"
                : "border border-[var(--border)]"
            }`}
          >
            {/* Six Sockets + Counter */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2" aria-hidden="true">
                {stoneItems.map(({ stone, state }) => {
                  const filled = state.status === "unlocked";
                  return (
                    <span
                      key={stone.id}
                      className="h-3.5 w-3.5 rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: filled
                          ? stone.colour
                          : "var(--border)",
                        boxShadow: filled ? `0 0 10px ${stone.colour}` : "none",
                      }}
                    />
                  );
                })}
              </div>
              <span className="text-sm font-medium text-[var(--text)] tabular-nums">
                {allComplete
                  ? "Gauntlet complete"
                  : `${unlockedCount} / 6 stones`}
              </span>
            </div>

            {/* Watch Passport + Hold-to-Snap */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPassportOpen(true)}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                Watch passport
              </button>

              <button
                type="button"
                onPointerDown={startSnapHold}
                onPointerUp={cancelSnapHold}
                onPointerLeave={cancelSnapHold}
                onPointerCancel={cancelSnapHold}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    executeSnap();
                  }
                }}
                aria-label={
                  snappedIds.length > 0
                    ? "Reverse snap"
                    : "Hold for 1 second to snap"
                }
                className="relative inline-flex items-center gap-2 overflow-hidden rounded-[8px] border border-[var(--accent)] bg-[var(--accent)]/15 px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--accent)]/25 transition-colors cursor-pointer select-none"
              >
                {/* 1s Hold-to-snap fill progress */}
                {snapHoldProgress > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[var(--accent)]/45"
                    style={{ width: `${snapHoldProgress * 100}%` }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {snappedIds.length > 0 ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      <span>Reverse snap</span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" />
                      <span>Snap</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Watch Passport Modal */}
      <AnimatePresence>
        {passportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label="Watch passport"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
            onClick={() => setPassportOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[var(--text)]">
                  Watch passport
                </h3>
                <button
                  type="button"
                  onClick={() => setPassportOpen(false)}
                  aria-label="Close watch passport"
                  className="grid h-8 w-8 place-items-center rounded-[8px] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="font-display text-4xl text-[var(--text)]">
                  {passportStats.watchedCount} / {passportStats.totalCount} titles
                </p>
                <p className="font-mono text-sm text-[var(--muted)] tabular-nums">
                  {passportStats.hours} hrs watched · {passportStats.currentPhase} ·{" "}
                  {passportStats.stonesCount} / 6 stones
                </p>
              </div>

              {passportStats.topRated.length > 0 && (
                <div className="space-y-1.5 border-t border-[var(--border)] pt-4">
                  <p className="text-sm font-medium text-[var(--muted)]">
                    Top rated
                  </p>
                  {passportStats.topRated.map((t, i) => (
                    <p key={t.id} className="text-sm text-[var(--text)]">
                      {i + 1}. {t.title} — {progressById[t.id]?.rating ?? 0}/10
                    </p>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={exportPassportPng}
                  className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Export PNG</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
