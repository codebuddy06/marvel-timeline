"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, ListChecks, Play, X } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { useWatchStore } from "@/store/useWatchStore";

const emptySubscribe = () => () => {};

interface WatchTrackerHudProps {
  catalog: EnrichedMcuTitle[];
  onSelectTitle: (title: EnrichedMcuTitle) => void;
}

export function WatchTrackerHud({
  catalog,
  onSelectTitle,
}: WatchTrackerHudProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const focusMode = useWatchStore((s) => s.focusMode);
  const orderMode = useWatchStore((s) => s.orderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const progressById = useWatchStore((s) => s.progressById);
  const toggleWatched = useWatchStore((s) => s.toggleWatched);
  const bulkMarkWatched = useWatchStore((s) => s.bulkMarkWatched);

  const activeList = useMemo(() => {
    const main = catalog.filter((t) => !t.isLegacy && !t.isXMen);
    if (orderMode === "chronological") {
      return [...main].sort(
        (a, b) => a.chronologicalIndex - b.chronologicalIndex
      );
    }
    if (orderMode === "essential") {
      return main.filter((t) => t.watchPriority === "essential");
    }
    if (orderMode === "character" && characterFilter !== "all") {
      return main.filter((t) => t.characters.includes(characterFilter));
    }
    return main;
  }, [catalog, orderMode, characterFilter]);

  const stats = useMemo(() => {
    const total = activeList.length;
    if (!mounted || total === 0) {
      return {
        watchedCount: 0,
        total,
        pct: 0,
        hoursWatched: 0,
        hoursRemaining: 0,
        nextUp: activeList[0] ?? null,
        remaining: activeList,
      };
    }

    let watchedCount = 0;
    let minWatched = 0;
    let minRemaining = 0;
    const remaining: EnrichedMcuTitle[] = [];

    for (const item of activeList) {
      const w = Boolean(progressById[item.id]?.watched);
      if (w) {
        watchedCount++;
        minWatched += item.runtimeMin;
      } else {
        remaining.push(item);
        minRemaining += item.runtimeMin;
      }
    }

    return {
      watchedCount,
      total,
      pct: Math.round((watchedCount / total) * 100),
      hoursWatched: Math.round(minWatched / 60),
      hoursRemaining: Math.round(minRemaining / 60),
      nextUp: remaining[0] ?? null,
      remaining,
    };
  }, [activeList, mounted, progressById]);

  if (focusMode || !mounted) return null;

  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - stats.pct / 100);

  const markUpToPhase = (maxPhase: number) => {
    const ids = catalog
      .filter((t) => !t.isLegacy && t.phase <= maxPhase)
      .map((t) => t.id);
    bulkMarkWatched(ids, true);
  };

  return (
    <>
      {/* Sticky HUD Mini-Bar (folded into a compact circle by default) */}
      <div className="fixed bottom-[calc(max(3.5vh,36px)+16px)] sm:bottom-[calc(max(6vh,40px)+16px)] right-4 sm:right-6 z-30">
        {!expanded ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`Watch progress ${stats.pct}%. Expand tracker`}
            title={`${stats.hoursWatched}h watched · ${stats.hoursRemaining}h left`}
            className="grid h-12 w-12 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.22)] hover:border-[var(--accent)] transition-transform hover:scale-105 cursor-pointer"
          >
            <div className="relative h-9 w-9 grid place-items-center">
              <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute font-mono text-[9px] font-semibold text-[var(--text)] tabular-nums">
                {stats.pct}%
              </span>
            </div>
          </button>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)]"
          >
            {/* Progress Ring (click to fold back into circle) */}
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Fold watch tracker into circle"
              className="relative h-9 w-9 shrink-0 grid place-items-center cursor-pointer"
            >
              <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute font-mono text-[9px] font-semibold text-[var(--text)] tabular-nums">
                {stats.pct}%
              </span>
            </button>

            <div className="hidden sm:block text-left pr-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] tabular-nums">
                {stats.hoursWatched}h watched · {stats.hoursRemaining}h left
              </p>
              {stats.nextUp ? (
                <button
                  type="button"
                  onClick={() => onSelectTitle(stats.nextUp!)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Play className="h-3 w-3 text-[var(--accent)] fill-current" />
                  <span className="max-w-[170px] truncate">
                    Next: {stats.nextUp.title}
                  </span>
                </button>
              ) : (
                <p className="text-xs font-medium text-[var(--watched-text)]">
                  All caught up!
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <ListChecks className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Remaining ({stats.remaining.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Fold tracker"
              className="grid h-6 w-6 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </div>

      {/* Remaining Titles Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Remaining unwatched titles"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-[var(--surface-elevated)] border-l border-[var(--border)] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
                    {orderMode} order · {stats.remaining.length} remaining
                  </p>
                  <h3 className="font-display text-2xl uppercase text-[var(--text)]">
                    Up Next Queue
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close remaining queue"
                  className="rounded-full border border-[var(--border)] p-2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Bulk Actions */}
              <div className="border-b border-[var(--border)] px-5 py-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => markUpToPhase(3)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  Watched up to Phase 3
                </button>
                <button
                  type="button"
                  onClick={() => markUpToPhase(4)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  Watched up to Phase 4
                </button>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
                {stats.remaining.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[var(--muted)]">
                    You have watched every title in this path.
                  </div>
                ) : (
                  stats.remaining.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTitle(item);
                          setDrawerOpen(false);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="font-mono text-[10px] uppercase text-[var(--muted)]">
                          Phase 0{item.phase} · {item.year} ·{" "}
                          {item.runtimeMin > 0 ? `${item.runtimeMin}m` : "TBA"}
                        </p>
                        <p className="text-sm font-medium text-[var(--text)] truncate flex items-center gap-1">
                          <span>{item.title}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" />
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWatched(item.id)}
                        aria-label={`Mark ${item.title} watched`}
                        className="rounded-full border border-[var(--border)] p-2 text-[var(--muted)] hover:border-emerald-500/60 hover:text-[var(--watched-text)] transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
