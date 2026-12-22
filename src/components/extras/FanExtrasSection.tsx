"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, RotateCcw, Shuffle, Sparkles, Trash2, X } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

type TierKey = "S" | "A" | "B" | "C" | "D" | "F" | "DUMP";

const TIERS: Array<{ key: TierKey; label: string; color: string }> = [
  { key: "S", label: "S", color: "#ef4444" },
  { key: "A", label: "A", color: "#f97316" },
  { key: "B", label: "B", color: "#eab308" },
  { key: "C", label: "C", color: "#22c55e" },
  { key: "D", label: "D", color: "#38bdf8" },
  { key: "F", label: "F", color: "#a855f7" },
  { key: "DUMP", label: "DUMP", color: "#64748b" },
];

type TierBuckets = Record<TierKey, string[]>;

const emptyBuckets = (): TierBuckets => ({
  S: [],
  A: [],
  B: [],
  C: [],
  D: [],
  F: [],
  DUMP: [],
});

const TIER_STORAGE_KEY = "multiverse-tier-list-v1";
const SINGLE_ROW_VISIBLE_COUNT = 10;
const emptySubscribe = () => () => {};

function shuffleIds(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ShuffleFlight {
  liftY: number;
  swirlX: number;
  tilt: number;
  entryX: number;
  entryY: number;
  entryRot: number;
  delay: number;
}

function createMagicFlights(count: number): ShuffleFlight[] {
  return Array.from({ length: count }, (_, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    return {
      liftY: -(26 + Math.random() * 34),
      swirlX: dir * (55 + Math.random() * 130) + (Math.random() - 0.5) * 60,
      tilt: (Math.random() - 0.5) * 30,
      entryX: (Math.random() - 0.5) * 260,
      entryY: -(24 + Math.random() * 44),
      entryRot: (Math.random() - 0.5) * 26,
      delay: Math.random() * 0.14,
    };
  });
}

export function FanExtrasSection({ catalog }: { catalog: EnrichedMcuTitle[] }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Include ALL movies, series, specials, animated, X-Men & legacy entries
  const catalogById = useMemo(() => {
    const map = new Map<string, EnrichedMcuTitle>();
    catalog.forEach((item) => map.set(item.id, item));
    return map;
  }, [catalog]);

  const allIds = useMemo(() => catalog.map((t) => t.id), [catalog]);

  // Shuffled deck order initialized on client mount to keep SSR hydration deterministic
  const [deckOrder, setDeckOrder] = useState<string[]>(() => allIds);
  const [buckets, setBuckets] = useState<TierBuckets>(emptyBuckets);
  const [dragState, setDragState] = useState<{
    id: string;
    fromTier: TierKey | null;
  } | null>(null);
  const [hoveredTier, setHoveredTier] = useState<TierKey | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [activeTierBrush, setActiveTierBrush] = useState<TierKey>("S");
  const [shuffleFx, setShuffleFx] = useState<{
    phase: "idle" | "lifting" | "settling";
    gen: number;
    flights: ShuffleFlight[];
  }>({ phase: "idle", gen: 0, flights: [] });
  const shuffleTimersRef = useRef<number[]>([]);

  const clearShuffleTimers = () => {
    shuffleTimersRef.current.forEach((id) => window.clearTimeout(id));
    shuffleTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearShuffleTimers();
  }, []);

  const handleMagicReshuffle = () => {
    clearShuffleTimers();
    if (prefersReducedMotion) {
      setDeckOrder((prev) => shuffleIds(prev));
      return;
    }

    // Compute next random deck up front so incoming posters preload during the 380ms levitation
    const nextDeck = shuffleIds(deckOrder);
    nextDeck.slice(0, SINGLE_ROW_VISIBLE_COUNT + 4).forEach((id) => {
      const url = catalogById.get(id)?.posterUrl;
      if (url && typeof window !== "undefined") {
        const preloader = new window.Image();
        preloader.src = url;
      }
    });

    const flights = createMagicFlights(SINGLE_ROW_VISIBLE_COUNT);
    const nextGen = shuffleFx.gen + 1;
    setShuffleFx({ phase: "lifting", gen: nextGen, flights });

    const swapTimer = window.setTimeout(() => {
      setDeckOrder(nextDeck);
      setShuffleFx({ phase: "settling", gen: nextGen, flights });
    }, 380);

    const idleTimer = window.setTimeout(() => {
      setShuffleFx((curr) =>
        curr.gen === nextGen ? { ...curr, phase: "idle" } : curr
      );
    }, 1050);

    shuffleTimersRef.current = [swapTimer, idleTimer];
  };

  const clearDrag = () => {
    setDragState(null);
    setHoveredTier(null);
    setHoveredCardId(null);
  };

  const draggedItem = dragState ? catalogById.get(dragState.id) ?? null : null;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(TIER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<TierBuckets>;
          const validSet = new Set(allIds);
          const restored = emptyBuckets();
          TIERS.forEach(({ key }) => {
            const arr = parsed[key];
            if (Array.isArray(arr)) {
              restored[key] = arr.filter(
                (id): id is string => typeof id === "string" && validSet.has(id)
              );
            }
          });
          setBuckets(restored);
        }
      } catch {
        // ignore invalid localStorage
      }
      setDeckOrder(shuffleIds(allIds));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [allIds]);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(TIER_STORAGE_KEY, JSON.stringify(buckets));
    } catch {
      // ignore quota errors
    }
  }, [buckets, mounted]);

  const assignedSet = useMemo(() => {
    const set = new Set<string>();
    TIERS.forEach(({ key }) => {
      buckets[key].forEach((id) => set.add(id));
    });
    return set;
  }, [buckets]);

  const remainingPool = useMemo(() => {
    return deckOrder
      .filter((id) => !assignedSet.has(id))
      .map((id) => catalogById.get(id))
      .filter((t): t is EnrichedMcuTitle => Boolean(t));
  }, [deckOrder, assignedSet, catalogById]);

  // Keep only ONE row visible; as one is picked, the next random title slides in to fill the row
  const visibleRow = useMemo(
    () => remainingPool.slice(0, SINGLE_ROW_VISIBLE_COUNT),
    [remainingPool]
  );

  const assignToTier = (
    id: string,
    targetTier: TierKey,
    targetIndex?: number
  ) => {
    setBuckets((prev) => {
      const next: TierBuckets = {
        S: [...prev.S],
        A: [...prev.A],
        B: [...prev.B],
        C: [...prev.C],
        D: [...prev.D],
        F: [...prev.F],
        DUMP: [...prev.DUMP],
      };

      // Remove from any previous tier first
      TIERS.forEach(({ key }) => {
        next[key] = next[key].filter((existing) => existing !== id);
      });

      const list = next[targetTier];
      if (
        targetIndex !== undefined &&
        targetIndex >= 0 &&
        targetIndex <= list.length
      ) {
        list.splice(targetIndex, 0, id);
      } else {
        list.push(id);
      }
      return next;
    });
  };

  const removeFromTiers = (id: string) => {
    setBuckets((prev) => ({
      S: prev.S.filter((x) => x !== id),
      A: prev.A.filter((x) => x !== id),
      B: prev.B.filter((x) => x !== id),
      C: prev.C.filter((x) => x !== id),
      D: prev.D.filter((x) => x !== id),
      F: prev.F.filter((x) => x !== id),
      DUMP: prev.DUMP.filter((x) => x !== id),
    }));
    // Surface the removed title in the row so it can be re-ranked immediately
    setDeckOrder((prev) => [id, ...prev.filter((x) => x !== id)]);
  };

  const moveWithinTier = (tier: TierKey, id: string, delta: -1 | 1) => {
    setBuckets((prev) => {
      const list = [...prev[tier]];
      const idx = list.indexOf(id);
      if (idx === -1) return prev;
      const newIdx = idx + delta;
      if (newIdx < 0 || newIdx >= list.length) return prev;
      [list[idx], list[newIdx]] = [list[newIdx], list[idx]];
      return { ...prev, [tier]: list };
    });
  };

  const handleDropOnCard = (
    targetTier: TierKey,
    targetId: string,
    e: React.DragEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragState || dragState.id === targetId) {
      setDragState(null);
      return;
    }

    const draggedId = dragState.id;
    const fromTier = dragState.fromTier;
    clearDrag();

    setBuckets((prev) => {
      const next: TierBuckets = {
        S: [...prev.S],
        A: [...prev.A],
        B: [...prev.B],
        C: [...prev.C],
        D: [...prev.D],
        F: [...prev.F],
        DUMP: [...prev.DUMP],
      };

      // Same tier -> swap positions cleanly between each other
      if (fromTier === targetTier) {
        const list = next[targetTier];
        const a = list.indexOf(draggedId);
        const b = list.indexOf(targetId);
        if (a !== -1 && b !== -1) {
          [list[a], list[b]] = [list[b], list[a]];
        }
        return next;
      }

      // Remove from old tier if any, insert at target card's position
      TIERS.forEach(({ key }) => {
        next[key] = next[key].filter((x) => x !== draggedId);
      });
      const targetIdx = next[targetTier].indexOf(targetId);
      if (targetIdx === -1) {
        next[targetTier].push(draggedId);
      } else {
        next[targetTier].splice(targetIdx, 0, draggedId);
      }
      return next;
    });
  };

  const exportTierListPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 636;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#08090e";
    ctx.fillRect(0, 0, 960, 636);
    ctx.fillStyle = "#f2f0eb";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("MCU TIER LIST — MULTIVERSE TIMELINE", 32, 46);

    TIERS.forEach((tier, rowIdx) => {
      const y = 70 + rowIdx * 76;
      ctx.fillStyle = tier.color;
      ctx.fillRect(32, y, 76, 66);
      ctx.fillStyle = "#08090e";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(tier.label, tier.key === "DUMP" ? 40 : 62, y + 40);

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(116, y, 812, 66);

      const items = buckets[tier.key]
        .map((id) => catalogById.get(id))
        .filter((t): t is EnrichedMcuTitle => Boolean(t));
      ctx.fillStyle = "#f2f0eb";
      ctx.font = "14px sans-serif";
      const line = items.map((i) => i.title).join("  ·  ");
      ctx.fillText(line.slice(0, 92) || "—", 132, y + 38);
    });

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "mcu-tier-list.png";
    a.click();
  };

  return (
    <section
      id="fan-extras"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 py-20 border-t border-[var(--border)] space-y-16"
    >
      {/* S-F + Dump Tier-List Maker */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--card-solid)] p-6 sm:p-8 space-y-5 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
              Drag, Swap Positions or Tap to Assign · All {catalog.length}{" "}
              Movies &amp; Series
            </p>
            <h3 className="font-display text-3xl uppercase text-[var(--text)]">
              MCU Tier-List Maker
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Click-Assign Brush (includes DUMP) */}
            <div className="flex items-center gap-1 rounded-full border border-[var(--border)] p-1">
              {TIERS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTierBrush(t.key)}
                  className={`h-6 rounded-full font-mono text-[11px] font-bold cursor-pointer ${
                    t.key === "DUMP" ? "px-2" : "w-6"
                  } ${
                    activeTierBrush === t.key
                      ? "ring-2 ring-[var(--text)] ring-offset-1 ring-offset-[var(--bg)] text-black"
                      : "opacity-80 hover:opacity-100 text-black"
                  }`}
                  style={{ backgroundColor: t.color }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setBuckets(emptyBuckets())}
              title="Reset all tiers"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={exportTierListPng}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--bg)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export PNG</span>
            </button>
          </div>
        </div>

        {/* Tier Rows (S, A, B, C, D, F + DUMP) */}
        <div className="space-y-2.5">
          {TIERS.map((tier) => {
            const items = buckets[tier.key]
              .map((id) => catalogById.get(id))
              .filter((t): t is EnrichedMcuTitle => Boolean(t));
            const isAttracted = Boolean(dragState && hoveredTier === tier.key);
            const isOtherDimmed = Boolean(
              dragState && hoveredTier && hoveredTier !== tier.key
            );

            return (
              <div
                key={tier.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragState && hoveredTier !== tier.key) {
                    setHoveredTier(tier.key);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    if (hoveredTier === tier.key) setHoveredTier(null);
                    setHoveredCardId(null);
                  }
                }}
                onDrop={() => {
                  if (dragState) {
                    assignToTier(dragState.id, tier.key);
                    clearDrag();
                  }
                }}
                style={{
                  borderColor: isAttracted ? tier.color : undefined,
                  boxShadow: isAttracted
                    ? `0 0 28px -6px ${tier.color}88`
                    : undefined,
                  background: isAttracted
                    ? `linear-gradient(90deg, ${tier.color}28 0%, ${tier.color}0e 55%, var(--surface-elevated) 100%)`
                    : undefined,
                }}
                className={`flex items-stretch rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden min-h-[68px] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center ${
                  isAttracted
                    ? "scale-[1.018] -translate-y-0.5 z-10"
                    : isOtherDimmed
                      ? "opacity-55 scale-[0.992]"
                      : ""
                }`}
              >
                <div
                  className={`shrink-0 flex flex-col items-center justify-center font-display text-xl text-black select-none transition-all duration-200 ${
                    isAttracted ? "w-20" : "w-16"
                  }`}
                  style={{ backgroundColor: tier.color }}
                >
                  {tier.key === "DUMP" ? (
                    <div className="flex flex-col items-center leading-none gap-0.5">
                      <Trash2 className="h-4 w-4" />
                      <span className="text-xs tracking-wide">DUMP</span>
                    </div>
                  ) : (
                    tier.label
                  )}
                </div>

                <div className="flex-1 flex flex-wrap items-center gap-2.5 p-2.5">
                  {items.length === 0 && tier.key === "DUMP" && !isAttracted && (
                    <span className="text-xs text-[var(--muted)] px-1">
                      Drop skipped or unwanted movies &amp; series here
                    </span>
                  )}

                  {items.map((item, idx) => {
                    const isCardTarget = Boolean(
                      dragState &&
                        dragState.id !== item.id &&
                        hoveredCardId === item.id
                    );
                    const isBeingDragged = dragState?.id === item.id;

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                        draggable
                        onDragStart={() =>
                          setDragState({ id: item.id, fromTier: tier.key })
                        }
                        onDragEnd={clearDrag}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragState && hoveredTier !== tier.key) {
                            setHoveredTier(tier.key);
                          }
                          if (
                            dragState &&
                            dragState.id !== item.id &&
                            hoveredCardId !== item.id
                          ) {
                            setHoveredCardId(item.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (hoveredCardId === item.id) {
                            setHoveredCardId(null);
                          }
                        }}
                        onDrop={(e) => handleDropOnCard(tier.key, item.id, e)}
                        title={`${item.title} — drag onto another card to swap or use controls`}
                        style={{
                          boxShadow: isCardTarget
                            ? `0 0 18px ${tier.color}`
                            : undefined,
                        }}
                        className={`group relative w-14 sm:w-16 shrink-0 rounded-lg overflow-hidden cursor-grab active:cursor-grabbing ring-1 transition-transform duration-150 ${
                          isCardTarget
                            ? "scale-110 -translate-y-1 ring-2 ring-[var(--text)] z-20"
                            : isBeingDragged
                              ? "opacity-40 scale-95 ring-[var(--border)]"
                              : "ring-[var(--border)]"
                        }`}
                      >
                        <PosterArt title={item} compact watched />

                        {/* Quick controls overlay: move left / right / remove back to pool */}
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/80 px-1 py-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveWithinTier(tier.key, item.id, -1);
                            }}
                            disabled={idx === 0}
                            aria-label={`Move ${item.title} left`}
                            className="p-0.5 text-white/80 hover:text-white disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromTiers(item.id);
                            }}
                            aria-label={`Remove ${item.title} from ${tier.label}`}
                            className="p-0.5 text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveWithinTier(tier.key, item.id, 1);
                            }}
                            disabled={idx === items.length - 1}
                            aria-label={`Move ${item.title} right`}
                            className="p-0.5 text-white/80 hover:text-white disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Magnetic Landing Slot Preview when hovering row with a held movie */}
                  {isAttracted &&
                    draggedItem &&
                    dragState?.fromTier !== tier.key &&
                    !hoveredCardId && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.72, x: -8 }}
                        animate={{ opacity: 0.85, scale: 1, x: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 26,
                        }}
                        className="relative w-14 sm:w-16 shrink-0 rounded-lg overflow-hidden ring-2 pointer-events-none"
                        style={{
                          boxShadow: `0 0 20px -2px ${tier.color}`,
                          border: `1.5px solid ${tier.color}`,
                        }}
                      >
                        <div className="opacity-55">
                          <PosterArt title={draggedItem} compact watched />
                        </div>
                      </motion.div>
                    )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Single-Row Random Pool (fills automatically as items are ranked) */}
        <div className="relative space-y-3 pt-2 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-[var(--muted)] tabular-nums">
              {remainingPool.length > 0
                ? `${remainingPool.length} remaining in random deck · showing 1 row (picking auto-draws next)`
                : `All ${catalog.length} titles ranked!`}
            </p>

            {remainingPool.length > 1 && (
              <button
                type="button"
                onClick={handleMagicReshuffle}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
                  shuffleFx.phase !== "idle"
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                }`}
              >
                {shuffleFx.phase !== "idle" ? (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)] animate-spin" />
                ) : (
                  <Shuffle className="h-3 w-3" />
                )}
                <span>
                  {shuffleFx.phase === "idle" ? "Reshuffle deck" : "Shuffling..."}
                </span>
              </button>
            )}
          </div>

          {/* Subtle arcane shimmer glow across deck while levitating & swapping */}
          <AnimatePresence>
            {shuffleFx.phase !== "idle" && (
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1.02 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="pointer-events-none absolute -inset-x-4 top-8 bottom-0 z-0 rounded-2xl"
                style={{
                  background:
                    "radial-gradient(ellipse 75% 85% at 50% 45%, var(--phase-tint) 0%, var(--phase-tint-2) 45%, transparent 80%)",
                }}
              />
            )}
          </AnimatePresence>

          {visibleRow.length > 0 && (
            <div className="relative z-10 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5 sm:gap-3 overflow-visible">
              {visibleRow.map((item, idx) => {
                const visibilityClass =
                  idx >= 8
                    ? "hidden lg:block"
                    : idx >= 6
                      ? "hidden md:block"
                      : idx >= 4
                        ? "hidden sm:block"
                        : "";
                const flight = shuffleFx.flights[idx];
                const isLifting = shuffleFx.phase === "lifting" && flight;
                const isSettling = shuffleFx.phase === "settling" && flight;

                return (
                  <motion.button
                    key={item.id}
                    layout="position"
                    type="button"
                    draggable={shuffleFx.phase === "idle"}
                    onDragStart={() =>
                      setDragState({ id: item.id, fromTier: null })
                    }
                    onDragEnd={clearDrag}
                    title={`Assign ${item.title} to ${activeTierBrush}`}
                    aria-label={`Assign ${item.title} to ${activeTierBrush}`}
                    onClick={() => assignToTier(item.id, activeTierBrush)}
                    initial={
                      isSettling
                        ? {
                            x: flight.entryX,
                            y: flight.entryY,
                            rotate: flight.entryRot,
                            scale: 0.82,
                            opacity: 0.15,
                          }
                        : false
                    }
                    animate={
                      isLifting
                        ? {
                            x: [0, flight.swirlX * 0.55, flight.swirlX],
                            y: [0, flight.liftY, flight.liftY * 0.85],
                            rotate: [0, flight.tilt, -flight.tilt * 0.65],
                            scale: [1, 1.1, 0.96],
                            opacity: [1, 0.96, 0.84],
                          }
                        : {
                            x: 0,
                            y: 0,
                            rotate: 0,
                            scale: 1,
                            opacity: 1,
                          }
                    }
                    transition={
                      isLifting
                        ? {
                            duration: 0.38,
                            ease: [0.22, 1, 0.36, 1],
                          }
                        : isSettling
                          ? {
                              type: "spring",
                              stiffness: 230,
                              damping: 19,
                              mass: 0.85,
                              delay: flight.delay,
                            }
                          : { duration: 0.2 }
                    }
                    whileHover={
                      shuffleFx.phase === "idle" && !prefersReducedMotion
                        ? { y: -5, scale: 1.03 }
                        : undefined
                    }
                    style={{
                      zIndex: isLifting || isSettling ? 30 + idx : undefined,
                      boxShadow:
                        isLifting || isSettling
                          ? "0 18px 34px -10px var(--glow)"
                          : undefined,
                    }}
                    className={`group relative w-full text-left rounded-lg cursor-grab active:cursor-grabbing will-change-transform ${visibilityClass}`}
                  >
                    <PosterArt title={item} compact watched />
                    <p className="mt-1 text-[11px] text-[var(--muted)] group-hover:text-[var(--text)] truncate text-center">
                      {item.title}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
