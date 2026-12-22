"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Download,
  Eraser,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

interface TierConfig {
  id: string;
  label: string;
  color: string;
  isDump?: boolean;
}

type TierBuckets = Record<string, string[]>;
type DeckFilterMode = "all" | "movie" | "series" | "xmen";

const DEFAULT_LIST_TITLE = "MCU Tier-List Maker";

const DEFAULT_TIERS: TierConfig[] = [
  { id: "S", label: "S", color: "#ef4444" },
  { id: "A", label: "A", color: "#f97316" },
  { id: "B", label: "B", color: "#eab308" },
  { id: "C", label: "C", color: "#22c55e" },
  { id: "D", label: "D", color: "#38bdf8" },
  { id: "F", label: "F", color: "#a855f7" },
  { id: "DUMP", label: "DUMP", color: "#64748b", isDump: true },
];

const TIER_PRESETS: Array<{
  id: string;
  name: string;
  title: string;
  tiers: TierConfig[];
}> = [
  {
    id: "classic",
    name: "Classic S–F",
    title: "MCU Tier-List Maker",
    tiers: DEFAULT_TIERS,
  },
  {
    id: "vibes",
    name: "Marvel Vibes",
    title: "My Marvel Rewatch Vibes",
    tiers: [
      { id: "S", label: "Absolute Cinema", color: "#e11d48" },
      { id: "A", label: "Peak Marvel", color: "#f97316" },
      { id: "B", label: "Fun Ride", color: "#eab308" },
      { id: "C", label: "Mid / Fine", color: "#14b8a6" },
      { id: "D", label: "Forgettable", color: "#3b82f6" },
      { id: "F", label: "Multiverse Miss", color: "#8b5cf6" },
      { id: "DUMP", label: "DUMP", color: "#64748b", isDump: true },
    ],
  },
  {
    id: "concise",
    name: "4-Tier Quick",
    title: "Essential Marvel Rankings",
    tiers: [
      { id: "S", label: "GOAT", color: "#ef4444" },
      { id: "A", label: "Must Watch", color: "#f59e0b" },
      { id: "B", label: "Watch Once", color: "#22c55e" },
      { id: "C", label: "Skip", color: "#6366f1" },
      { id: "DUMP", label: "DUMP", color: "#64748b", isDump: true },
    ],
  },
];

const SWATCH_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#38bdf8",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

const TIER_STORAGE_KEY = "multiverse-tier-list-v1";
const TIER_CONFIG_STORAGE_KEY = "multiverse-tier-config-v1";
const SINGLE_ROW_VISIBLE_COUNT = 10;

function getReadableInk(hex: string): "#08090e" | "#f8fafc" {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "#08090e";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? "#08090e" : "#f8fafc";
}

function makeEmptyBuckets(tiers: TierConfig[]): TierBuckets {
  const map: TierBuckets = {};
  tiers.forEach((t) => {
    map[t.id] = [];
  });
  return map;
}

function cloneBuckets(prev: TierBuckets, tiers: TierConfig[]): TierBuckets {
  const next: TierBuckets = {};
  tiers.forEach((t) => {
    next[t.id] = [...(prev[t.id] ?? [])];
  });
  Object.keys(prev).forEach((k) => {
    if (!next[k]) next[k] = [...prev[k]];
  });
  return next;
}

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

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url || typeof window === "undefined") {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 1600);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export function FanExtrasSection({ catalog }: { catalog: EnrichedMcuTitle[] }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [storageReady, setStorageReady] = useState(false);

  // Include ALL movies, series, specials, animated, X-Men & legacy entries
  const catalogById = useMemo(() => {
    const map = new Map<string, EnrichedMcuTitle>();
    catalog.forEach((item) => map.set(item.id, item));
    return map;
  }, [catalog]);

  const allIds = useMemo(() => catalog.map((t) => t.id), [catalog]);

  // Custom tier-list configuration + ranked buckets
  const [listTitle, setListTitle] = useState<string>(DEFAULT_LIST_TITLE);
  const [tiers, setTiers] = useState<TierConfig[]>(DEFAULT_TIERS);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Deck filtering (All / Movies / Series / X-Men + text search)
  const [deckSearch, setDeckSearch] = useState("");
  const [deckFilter, setDeckFilter] = useState<DeckFilterMode>("all");

  // Shuffled deck order initialized on client mount to keep SSR hydration deterministic
  const [deckOrder, setDeckOrder] = useState<string[]>(() => allIds);
  const [buckets, setBuckets] = useState<TierBuckets>(() =>
    makeEmptyBuckets(DEFAULT_TIERS)
  );
  const [dragState, setDragState] = useState<{
    id: string;
    fromTier: string | null;
  } | null>(null);
  const [hoveredTier, setHoveredTier] = useState<string | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [activeTierBrush, setActiveTierBrush] = useState<string>("S");
  const [poppedTierId, setPoppedTierId] = useState<string | null>(null);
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

  useEffect(() => {
    if (!poppedTierId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPoppedTierId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [poppedTierId]);

  const handleSelectTierPill = (tierId: string) => {
    setActiveTierBrush(tierId);
    setPoppedTierId((prev) => (prev === tierId ? null : tierId));
  };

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

  // Restore saved custom tier config & buckets cleanly
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      let activeTiers = DEFAULT_TIERS;
      try {
        const rawConfig = window.localStorage.getItem(TIER_CONFIG_STORAGE_KEY);
        if (rawConfig) {
          const parsedCfg = JSON.parse(rawConfig) as {
            title?: unknown;
            tiers?: unknown;
          };
          if (typeof parsedCfg.title === "string" && parsedCfg.title.trim()) {
            setListTitle(parsedCfg.title.slice(0, 60));
          }
          if (Array.isArray(parsedCfg.tiers)) {
            const validTiers = parsedCfg.tiers.filter(
              (t): t is TierConfig =>
                Boolean(t) &&
                typeof t === "object" &&
                typeof (t as TierConfig).id === "string" &&
                typeof (t as TierConfig).label === "string" &&
                typeof (t as TierConfig).color === "string"
            );
            if (validTiers.length >= 2) {
              activeTiers = validTiers.map((t) => ({
                id: t.id,
                label: t.label.slice(0, 20) || t.id,
                color: /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color : "#3b82f6",
                isDump: Boolean(t.isDump || t.id === "DUMP"),
              }));
              setTiers(activeTiers);
              setActiveTierBrush(activeTiers[0].id);
            }
          }
        }
      } catch {
        // ignore invalid config storage
      }

      try {
        const rawBuckets = window.localStorage.getItem(TIER_STORAGE_KEY);
        if (rawBuckets) {
          const parsed = JSON.parse(rawBuckets) as Record<string, unknown>;
          const validSet = new Set(allIds);
          const restored = makeEmptyBuckets(activeTiers);
          activeTiers.forEach(({ id }) => {
            const arr = parsed[id];
            if (Array.isArray(arr)) {
              restored[id] = arr.filter(
                (item): item is string =>
                  typeof item === "string" && validSet.has(item)
              );
            }
          });
          setBuckets(restored);
        } else {
          setBuckets(makeEmptyBuckets(activeTiers));
        }
      } catch {
        setBuckets(makeEmptyBuckets(activeTiers));
      }

      setDeckOrder(shuffleIds(allIds));
      setStorageReady(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [allIds]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(TIER_STORAGE_KEY, JSON.stringify(buckets));
    } catch {
      // ignore quota errors
    }
  }, [buckets, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(
        TIER_CONFIG_STORAGE_KEY,
        JSON.stringify({ title: listTitle, tiers })
      );
    } catch {
      // ignore quota errors
    }
  }, [listTitle, tiers, storageReady]);

  // Keep active brush pointing to an existing tier
  const effectiveBrushId = useMemo(() => {
    if (tiers.some((t) => t.id === activeTierBrush)) return activeTierBrush;
    return tiers[0]?.id ?? "S";
  }, [tiers, activeTierBrush]);

  const activeBrushTier =
    tiers.find((t) => t.id === effectiveBrushId) ?? tiers[0];

  const assignedSet = useMemo(() => {
    const set = new Set<string>();
    tiers.forEach(({ id }) => {
      (buckets[id] ?? []).forEach((itemId) => set.add(itemId));
    });
    return set;
  }, [buckets, tiers]);

  const totalRankedCount = assignedSet.size;

  const remainingPool = useMemo(() => {
    return deckOrder
      .filter((id) => !assignedSet.has(id))
      .map((id) => catalogById.get(id))
      .filter((t): t is EnrichedMcuTitle => Boolean(t));
  }, [deckOrder, assignedSet, catalogById]);

  const filteredPool = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    return remainingPool.filter((item) => {
      if (deckFilter === "movie" && item.type !== "movie") return false;
      if (
        deckFilter === "series" &&
        item.type !== "series" &&
        item.type !== "animated" &&
        item.type !== "special"
      ) {
        return false;
      }
      if (deckFilter === "xmen" && !item.isXMen) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [remainingPool, deckFilter, deckSearch]);

  // Keep only ONE row visible; as one is picked, the next title slides in automatically
  const visibleRow = useMemo(
    () => filteredPool.slice(0, SINGLE_ROW_VISIBLE_COUNT),
    [filteredPool]
  );

  // Tier customization actions
  const updateTier = (tierId: string, patch: Partial<TierConfig>) => {
    setTiers((prev) =>
      prev.map((t) => (t.id === tierId ? { ...t, ...patch } : t))
    );
  };

  const moveTierRow = (tierId: string, delta: -1 | 1) => {
    setTiers((prev) => {
      const idx = prev.findIndex((t) => t.id === tierId);
      if (idx === -1) return prev;
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const addCustomTier = () => {
    if (tiers.length >= 10) return;
    const id = `custom-${Date.now().toString(36)}`;
    const color = SWATCH_COLORS[(tiers.length * 3) % SWATCH_COLORS.length];
    const newTier: TierConfig = {
      id,
      label: `Tier ${tiers.filter((t) => !t.isDump).length + 1}`,
      color,
    };

    setTiers((prev) => {
      const dumpIdx = prev.findIndex((t) => t.isDump);
      if (dumpIdx === -1) return [...prev, newTier];
      const copy = [...prev];
      copy.splice(dumpIdx, 0, newTier);
      return copy;
    });
    setBuckets((prev) => ({ ...prev, [id]: [] }));
    setActiveTierBrush(id);
  };

  const deleteCustomTier = (tierId: string) => {
    const nonDumpCount = tiers.filter((t) => !t.isDump).length;
    const target = tiers.find((t) => t.id === tierId);
    if (!target || target.isDump || nonDumpCount <= 2) return;

    const orphaned = buckets[tierId] ?? [];
    setTiers((prev) => prev.filter((t) => t.id !== tierId));
    setBuckets((prev) => {
      const next = { ...prev };
      delete next[tierId];
      return next;
    });
    if (orphaned.length > 0) {
      setDeckOrder((prev) => [
        ...orphaned,
        ...prev.filter((id) => !orphaned.includes(id)),
      ]);
    }
  };

  const clearSingleTier = (tierId: string) => {
    const returning = buckets[tierId] ?? [];
    if (returning.length === 0) return;
    setBuckets((prev) => ({ ...prev, [tierId]: [] }));
    setDeckOrder((prev) => [
      ...returning,
      ...prev.filter((id) => !returning.includes(id)),
    ]);
  };

  const applyPreset = (preset: (typeof TIER_PRESETS)[number]) => {
    // Preserve ranked titles across any matching tier IDs and return unmapped ones to the deck
    const presetIds = new Set(preset.tiers.map((t) => t.id));
    const orphaned: string[] = [];
    Object.entries(buckets).forEach(([tid, list]) => {
      if (!presetIds.has(tid) && list.length > 0) {
        orphaned.push(...list);
      }
    });
    setListTitle(preset.title);
    setTiers(preset.tiers);
    setBuckets((prev) => {
      const next = makeEmptyBuckets(preset.tiers);
      preset.tiers.forEach((t) => {
        if (prev[t.id]) next[t.id] = [...prev[t.id]];
      });
      return next;
    });
    if (orphaned.length > 0) {
      setDeckOrder((prev) => [
        ...orphaned,
        ...prev.filter((id) => !orphaned.includes(id)),
      ]);
    }
    setActiveTierBrush(preset.tiers[0]?.id ?? "S");
  };

  const assignToTier = (
    id: string,
    targetTier: string,
    targetIndex?: number
  ) => {
    setBuckets((prev) => {
      const next = cloneBuckets(prev, tiers);
      Object.keys(next).forEach((key) => {
        next[key] = next[key].filter((existing) => existing !== id);
      });

      const list = next[targetTier] ?? [];
      if (
        targetIndex !== undefined &&
        targetIndex >= 0 &&
        targetIndex <= list.length
      ) {
        list.splice(targetIndex, 0, id);
      } else {
        list.push(id);
      }
      next[targetTier] = list;
      return next;
    });
  };

  const removeFromTiers = (id: string) => {
    setBuckets((prev) => {
      const next = cloneBuckets(prev, tiers);
      Object.keys(next).forEach((key) => {
        next[key] = next[key].filter((x) => x !== id);
      });
      return next;
    });
    // Surface the removed title in the row so it can be re-ranked immediately
    setDeckOrder((prev) => [id, ...prev.filter((x) => x !== id)]);
  };

  const moveWithinTier = (tierId: string, id: string, delta: -1 | 1) => {
    setBuckets((prev) => {
      const list = [...(prev[tierId] ?? [])];
      const idx = list.indexOf(id);
      if (idx === -1) return prev;
      const newIdx = idx + delta;
      if (newIdx < 0 || newIdx >= list.length) return prev;
      [list[idx], list[newIdx]] = [list[newIdx], list[idx]];
      return { ...prev, [tierId]: list };
    });
  };

  const handleDropOnCard = (
    targetTier: string,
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
      const next = cloneBuckets(prev, tiers);

      // Same tier -> swap positions cleanly between each other
      if (fromTier === targetTier) {
        const list = next[targetTier] ?? [];
        const a = list.indexOf(draggedId);
        const b = list.indexOf(targetId);
        if (a !== -1 && b !== -1) {
          [list[a], list[b]] = [list[b], list[a]];
        }
        return next;
      }

      // Remove from old tier if any, insert at target card's position
      Object.keys(next).forEach((key) => {
        next[key] = next[key].filter((x) => x !== draggedId);
      });
      const list = next[targetTier] ?? [];
      const targetIdx = list.indexOf(targetId);
      if (targetIdx === -1) {
        list.push(draggedId);
      } else {
        list.splice(targetIdx, 0, draggedId);
      }
      next[targetTier] = list;
      return next;
    });
  };

  const exportTierListPng = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const width = 1080;
      const headerHeight = 96;
      const footerHeight = 46;
      const badgeWidth = 148;
      const rowPad = 12;
      const cardW = 74;
      const cardH = 108;
      const gap = 10;
      const contentWidth = width - 64 - badgeWidth - rowPad * 2;
      const perRow = Math.max(1, Math.floor((contentWidth + gap) / (cardW + gap)));

      const rowLayouts = tiers.map((tier) => {
        const items = (buckets[tier.id] ?? [])
          .map((id) => catalogById.get(id))
          .filter((t): t is EnrichedMcuTitle => Boolean(t));
        const lines = Math.max(1, Math.ceil(items.length / perRow));
        const height = Math.max(92, lines * cardH + (lines - 1) * gap + rowPad * 2);
        return { tier, items, height };
      });

      const totalHeight =
        headerHeight +
        rowLayouts.reduce((acc, r) => acc + r.height + 10, 0) +
        footerHeight;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = totalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Load unique poster images cleanly in parallel (falls back silently if blocked)
      const uniquePosters = new Map<string, HTMLImageElement | null>();
      const allRanked = rowLayouts.flatMap((r) => r.items);
      await Promise.all(
        allRanked.map(async (item) => {
          if (item.posterUrl && !uniquePosters.has(item.posterUrl)) {
            uniquePosters.set(item.posterUrl, await loadCorsImage(item.posterUrl));
          }
        })
      );

      // Background
      ctx.fillStyle = "#08090e";
      ctx.fillRect(0, 0, width, totalHeight);

      // Header
      ctx.fillStyle = "#f2f0eb";
      ctx.font = "bold 30px sans-serif";
      const safeTitle = (listTitle.trim() || DEFAULT_LIST_TITLE).toUpperCase();
      ctx.fillText(safeTitle, 32, 48);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "14px monospace";
      ctx.fillText(
        `${totalRankedCount} OF ${catalog.length} RANKED · MULTIVERSE TIMELINE`,
        32,
        74
      );

      let y = headerHeight;
      rowLayouts.forEach(({ tier, items, height }) => {
        // Tier label block
        ctx.fillStyle = tier.color;
        ctx.beginPath();
        ctx.roundRect(32, y, badgeWidth, height, 10);
        ctx.fill();

        const ink = getReadableInk(tier.color);
        ctx.fillStyle = ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font =
          tier.label.length > 10
            ? "bold 15px sans-serif"
            : tier.label.length > 4
              ? "bold 19px sans-serif"
              : "bold 26px sans-serif";
        ctx.fillText(tier.label.slice(0, 18), 32 + badgeWidth / 2, y + height / 2, badgeWidth - 16);

        // Tier bucket surface
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.beginPath();
        ctx.roundRect(32 + badgeWidth + 8, y, width - 64 - badgeWidth - 8, height, 10);
        ctx.fill();

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";

        if (items.length === 0) {
          ctx.fillStyle = "rgba(184, 187, 200, 0.45)";
          ctx.font = "13px sans-serif";
          ctx.fillText("—", 32 + badgeWidth + 24, y + height / 2 + 5);
        } else {
          items.forEach((item, i) => {
            const col = i % perRow;
            const row = Math.floor(i / perRow);
            const cx = 32 + badgeWidth + 8 + rowPad + col * (cardW + gap);
            const cy = y + rowPad + row * (cardH + gap);

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(cx, cy, cardW, cardH, 6);
            ctx.clip();

            const img = item.posterUrl ? uniquePosters.get(item.posterUrl) : null;
            if (img) {
              ctx.drawImage(img, cx, cy, cardW, cardH);
            } else {
              ctx.fillStyle = "#161925";
              ctx.fillRect(cx, cy, cardW, cardH);
              ctx.fillStyle = tier.color;
              ctx.fillRect(cx, cy, cardW, 4);
              ctx.fillStyle = "#e2e8f0";
              ctx.font = "bold 10px sans-serif";
              ctx.fillText(item.title.slice(0, 11), cx + 5, cy + 26, cardW - 10);
            }
            ctx.restore();
          });
        }

        y += height + 10;
      });

      ctx.fillStyle = "#64748b";
      ctx.font = "12px monospace";
      ctx.fillText("marvel-timeline-eight.vercel.app", 32, totalHeight - 16);

      const link = document.createElement("a");
      const slug = safeTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      try {
        link.href = canvas.toDataURL("image/png");
        link.download = `${slug || "mcu-tier-list"}.png`;
        link.click();
      } catch {
        // Fallback if canvas is tainted
        const safeCanvas = document.createElement("canvas");
        safeCanvas.width = 960;
        safeCanvas.height = Math.max(240, 110 + tiers.length * 76);
        const sCtx = safeCanvas.getContext("2d");
        if (sCtx) {
          sCtx.fillStyle = "#08090e";
          sCtx.fillRect(0, 0, safeCanvas.width, safeCanvas.height);
          sCtx.fillStyle = "#f2f0eb";
          sCtx.font = "bold 26px sans-serif";
          sCtx.fillText(safeTitle, 32, 46);
          tiers.forEach((tier, rIdx) => {
            const ry = 70 + rIdx * 76;
            sCtx.fillStyle = tier.color;
            sCtx.fillRect(32, ry, 120, 64);
            sCtx.fillStyle = getReadableInk(tier.color);
            sCtx.font = "bold 16px sans-serif";
            sCtx.fillText(tier.label.slice(0, 14), 40, ry + 38, 104);
            sCtx.fillStyle = "rgba(255,255,255,0.06)";
            sCtx.fillRect(160, ry, 768, 64);
            const names = (buckets[tier.id] ?? [])
              .map((id) => catalogById.get(id)?.title)
              .filter(Boolean)
              .join("  ·  ");
            sCtx.fillStyle = "#f2f0eb";
            sCtx.font = "13px sans-serif";
            sCtx.fillText(names.slice(0, 86) || "—", 174, ry + 36);
          });
          link.href = safeCanvas.toDataURL("image/png");
          link.download = `${slug || "mcu-tier-list"}.png`;
          link.click();
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section
      id="fan-extras"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 py-20 border-t border-[var(--border)] space-y-16"
    >
      {/* S-F + Custom + Dump Tier-List Maker */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--card-solid)] p-5 sm:p-8 space-y-5 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
              Drag, Swap Positions or Tap to Assign · All {catalog.length}{" "}
              Movies &amp; Series
            </p>
            {isCustomizing ? (
              <input
                type="text"
                value={listTitle}
                maxLength={60}
                onChange={(e) => setListTitle(e.target.value)}
                onBlur={() => {
                  if (!listTitle.trim()) setListTitle(DEFAULT_LIST_TITLE);
                }}
                aria-label="Custom tier list name"
                placeholder="Name your tier list..."
                className="mt-1 w-full max-w-md rounded-xl border border-[var(--accent)]/60 bg-[var(--surface-elevated)] px-3 py-1.5 font-display text-2xl sm:text-3xl uppercase text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            ) : (
              <h3 className="font-display text-3xl uppercase text-[var(--text)] truncate">
                {listTitle || DEFAULT_LIST_TITLE}
              </h3>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Click-Assign Brush & Pop-Out Showcase Trigger (supports custom tier names & colors) */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--border)] p-1 max-w-full">
              {tiers.map((t) => {
                const ink = getReadableInk(t.color);
                const isSingle = t.label.trim().length <= 2;
                const count = (buckets[t.id] ?? []).length;
                const isPopped = poppedTierId === t.id;
                return (
                  <motion.button
                    key={t.id}
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                    onClick={() => handleSelectTierPill(t.id)}
                    aria-expanded={isPopped}
                    aria-label={`${t.label} tier (${count} titles) — pop out movies`}
                    title={`Click to pop out ${t.label} movies & set quick-assign brush (${count})`}
                    className={`relative h-6 rounded-full font-mono text-[11px] font-bold cursor-pointer transition-all ${
                      isSingle ? "w-6" : "px-2 max-w-[92px] truncate"
                    } ${
                      isPopped || effectiveBrushId === t.id
                        ? "ring-2 ring-[var(--text)] ring-offset-1 ring-offset-[var(--bg)] opacity-100 scale-105"
                        : "opacity-85 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: t.color,
                      color: ink,
                      boxShadow: isPopped ? `0 0 14px ${t.color}` : undefined,
                    }}
                  >
                    <span>{t.label}</span>
                    {count > 0 && (
                      <span
                        style={{ borderColor: t.color }}
                        className="pointer-events-none absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full border bg-[var(--surface-elevated)] text-[var(--text)] font-mono text-[9px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
                      >
                        {count}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsCustomizing((prev) => !prev)}
              aria-pressed={isCustomizing}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                isCustomizing
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
              }`}
            >
              {isCustomizing ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <SlidersHorizontal className="h-3.5 w-3.5" />
              )}
              <span>{isCustomizing ? "Done" : "Custom"}</span>
            </button>

            <button
              type="button"
              onClick={() => setBuckets(makeEmptyBuckets(tiers))}
              title="Reset ranked titles"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={exportTierListPng}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--bg)] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? "Exporting..." : "Export PNG"}</span>
            </button>
          </div>
        </div>

        {/* Custom Studio Toolbar (opens when user presses Custom) */}
        <AnimatePresence initial={false}>
          {isCustomizing && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--accent)] mr-1">
                  <Palette className="h-3.5 w-3.5" />
                  <span>Presets:</span>
                </span>
                {TIER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addCustomTier}
                  disabled={tiers.length >= 10}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/12 px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)]/20 disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add tier ({tiers.length}/10)</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset(TIER_PRESETS[0])}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Default tiers
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pop-Out Tier Showcase (triggered when clicking any tier pill or row badge) */}
        <AnimatePresence mode="wait">
          {poppedTierId &&
            (() => {
              const poppedTier = tiers.find((t) => t.id === poppedTierId);
              if (!poppedTier) return null;
              const poppedItems = (buckets[poppedTier.id] ?? [])
                .map((id) => catalogById.get(id))
                .filter((t): t is EnrichedMcuTitle => Boolean(t));
              const poppedInk = getReadableInk(poppedTier.color);

              return (
                <motion.div
                  key={`popout-${poppedTier.id}`}
                  role="region"
                  aria-label={`${poppedTier.label} tier popped-out showcase`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.94, y: -12 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          scale: 0.95,
                          y: -8,
                          transition: { duration: 0.15, ease: "easeOut" },
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.14 }
                      : { type: "spring", stiffness: 420, damping: 25 }
                  }
                  style={{
                    borderColor: poppedTier.color,
                    boxShadow: `0 22px 46px -14px ${poppedTier.color}66`,
                    background: `linear-gradient(135deg, ${poppedTier.color}22 0%, ${poppedTier.color}0a 55%, var(--surface-elevated) 100%)`,
                  }}
                  className="rounded-2xl border-2 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="inline-flex items-center justify-center rounded-xl px-3 py-1 font-display text-lg sm:text-xl uppercase shrink-0"
                        style={{
                          backgroundColor: poppedTier.color,
                          color: poppedInk,
                        }}
                      >
                        {poppedTier.label}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)]">
                          {poppedItems.length > 0
                            ? `${poppedItems.length} ${poppedItems.length === 1 ? "title" : "titles"} in ${poppedTier.label}`
                            : `${poppedTier.label} is currently empty`}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Active brush — tap any deck poster below to pop it right in
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {poppedItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearSingleTier(poppedTier.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                          <span>Clear row</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPoppedTierId(null)}
                        aria-label="Close tier pop-out"
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Close</span>
                      </button>
                    </div>
                  </div>

                  {poppedItems.length > 0 ? (
                    <div className="flex flex-wrap items-start gap-3 sm:gap-4">
                      {poppedItems.map((item, idx) => (
                        <motion.div
                          key={`${poppedTier.id}-${item.id}`}
                          layout
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  scale: 0.45,
                                  y: 26,
                                  rotate: idx % 2 === 0 ? -6 : 6,
                                }
                          }
                          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0, transition: { duration: 0.1 } }
                              : {
                                  opacity: 0,
                                  scale: 0.5,
                                  y: 14,
                                  transition: { duration: 0.12, ease: "easeOut" },
                                }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.14 }
                              : {
                                  type: "spring",
                                  stiffness: 430,
                                  damping: 19,
                                  delay: Math.min(idx * 0.045, 0.36),
                                }
                          }
                          whileHover={
                            prefersReducedMotion ? undefined : { y: -6, scale: 1.05 }
                          }
                          className="group w-20 sm:w-24 flex flex-col items-center"
                        >
                          <div
                            className="relative w-full rounded-xl overflow-hidden border"
                            style={{
                              borderColor: `${poppedTier.color}99`,
                              boxShadow: `0 14px 30px -10px ${poppedTier.color}75`,
                            }}
                          >
                            <PosterArt title={item} compact watched />
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/80 px-1.5 py-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() =>
                                  moveWithinTier(poppedTier.id, item.id, -1)
                                }
                                disabled={idx === 0}
                                aria-label={`Move ${item.title} left`}
                                className="p-0.5 text-white/85 hover:text-white disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFromTiers(item.id)}
                                aria-label={`Remove ${item.title} from ${poppedTier.label}`}
                                className="p-0.5 text-red-400 hover:text-red-300 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  moveWithinTier(poppedTier.id, item.id, 1)
                                }
                                disabled={idx === poppedItems.length - 1}
                                aria-label={`Move ${item.title} right`}
                                className="p-0.5 text-white/85 hover:text-white disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1.5 text-[11px] font-semibold leading-tight text-[var(--text)] line-clamp-2 text-center">
                            {item.title}
                          </p>
                          <span className="font-mono text-[10px] text-[var(--muted)]">
                            {item.year}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div
                      className="rounded-xl border border-dashed px-4 py-5 text-center text-xs sm:text-sm text-[var(--muted)]"
                      style={{ borderColor: `${poppedTier.color}70` }}
                    >
                      No movies or series in{" "}
                      <strong className="text-[var(--text)]">
                        {poppedTier.label}
                      </strong>{" "}
                      yet — click any poster in the deck below or drag one into
                      this row.
                    </div>
                  )}
                </motion.div>
              );
            })()}
        </AnimatePresence>

        {/* Tier Rows */}
        <div className="space-y-2.5">
          {tiers.map((tier, tierIdx) => {
            const items = (buckets[tier.id] ?? [])
              .map((id) => catalogById.get(id))
              .filter((t): t is EnrichedMcuTitle => Boolean(t));
            const isAttracted = Boolean(dragState && hoveredTier === tier.id);
            const isOtherDimmed = Boolean(
              dragState && hoveredTier && hoveredTier !== tier.id
            );
            const tierInk = getReadableInk(tier.color);
            const labelLen = tier.label.trim().length;
            const badgeTextClass =
              labelLen <= 2
                ? "text-xl"
                : labelLen <= 6
                  ? "text-sm sm:text-base"
                  : "text-[11px] sm:text-xs leading-tight";
            const nonDumpCount = tiers.filter((t) => !t.isDump).length;
            const canDeleteTier = !tier.isDump && nonDumpCount > 2;

            return (
              <div
                key={tier.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragState && hoveredTier !== tier.id) {
                    setHoveredTier(tier.id);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    if (hoveredTier === tier.id) setHoveredTier(null);
                    setHoveredCardId(null);
                  }
                }}
                onDrop={() => {
                  if (dragState) {
                    assignToTier(dragState.id, tier.id);
                    clearDrag();
                  }
                }}
                style={{
                  borderColor: isAttracted
                    ? tier.color
                    : poppedTierId === tier.id
                      ? tier.color
                      : undefined,
                  boxShadow: isAttracted
                    ? `0 0 28px -6px ${tier.color}88`
                    : poppedTierId === tier.id
                      ? `0 0 22px -10px ${tier.color}66`
                      : undefined,
                  background: isAttracted
                    ? `linear-gradient(90deg, ${tier.color}28 0%, ${tier.color}0e 55%, var(--surface-elevated) 100%)`
                    : undefined,
                }}
                className={`flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center ${
                  isAttracted
                    ? "scale-[1.018] -translate-y-0.5 z-10"
                    : isOtherDimmed
                      ? "opacity-55 scale-[0.992]"
                      : ""
                }`}
              >
                {/* Inline Custom Controls Strip when Custom mode is active */}
                {isCustomizing && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border)]"
                    style={{ backgroundColor: `${tier.color}16` }}
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <input
                        type="text"
                        value={tier.label}
                        maxLength={20}
                        onChange={(e) =>
                          updateTier(tier.id, { label: e.target.value })
                        }
                        onBlur={() => {
                          if (!tier.label.trim()) {
                            updateTier(tier.id, {
                              label: tier.isDump ? "DUMP" : "Tier",
                            });
                          }
                        }}
                        aria-label={`Rename tier ${tier.label}`}
                        className="w-32 sm:w-40 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />

                      <div className="flex flex-wrap items-center gap-1">
                        {SWATCH_COLORS.map((swatch) => {
                          const isSelected =
                            tier.color.toLowerCase() === swatch.toLowerCase();
                          return (
                            <button
                              key={swatch}
                              type="button"
                              onClick={() => updateTier(tier.id, { color: swatch })}
                              aria-label={`Set ${tier.label} color to ${swatch}`}
                              className={`h-4 w-4 rounded-full cursor-pointer transition-transform ${
                                isSelected
                                  ? "scale-125 ring-2 ring-[var(--text)] ring-offset-1 ring-offset-[var(--bg)]"
                                  : "hover:scale-110 opacity-85 hover:opacity-100"
                              }`}
                              style={{ backgroundColor: swatch }}
                            />
                          );
                        })}
                        <label
                          title="Pick custom hex color"
                          className="relative h-5 w-5 rounded-full border border-[var(--border)] bg-[conic-gradient(#ef4444,#eab308,#22c55e,#38bdf8,#a855f7,#ef4444)] cursor-pointer overflow-hidden hover:scale-110 transition-transform"
                        >
                          <input
                            type="color"
                            value={tier.color}
                            onChange={(e) =>
                              updateTier(tier.id, { color: e.target.value })
                            }
                            aria-label={`Custom color picker for ${tier.label}`}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveTierRow(tier.id, -1)}
                        disabled={tierIdx === 0}
                        aria-label={`Move ${tier.label} tier up`}
                        title="Move tier up"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => moveTierRow(tier.id, 1)}
                        disabled={tierIdx === tiers.length - 1}
                        aria-label={`Move ${tier.label} tier down`}
                        title="Move tier down"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => clearSingleTier(tier.id)}
                        disabled={items.length === 0}
                        aria-label={`Clear ${tier.label} tier`}
                        title="Clear cards in this tier"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                      </button>

                      {canDeleteTier && (
                        <button
                          type="button"
                          onClick={() => deleteCustomTier(tier.id)}
                          aria-label={`Delete ${tier.label} tier`}
                          title="Delete tier row"
                          className="rounded-lg border border-red-500/35 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-stretch min-h-[68px]">
                  <button
                    type="button"
                    onClick={() => handleSelectTierPill(tier.id)}
                    aria-label={`Pop out ${tier.label} tier movies`}
                    title={`Click to pop out ${tier.label} movies (${items.length})`}
                    className={`shrink-0 flex flex-col items-center justify-center px-2 py-1 font-display select-none text-center break-words transition-all duration-200 cursor-pointer hover:brightness-110 ${badgeTextClass} ${
                      isAttracted
                        ? "w-20 sm:w-28"
                        : labelLen > 3
                          ? "w-20 sm:w-24"
                          : "w-16 sm:w-20"
                    }`}
                    style={{ backgroundColor: tier.color, color: tierInk }}
                  >
                    {tier.isDump ? (
                      <div className="flex flex-col items-center leading-none gap-0.5">
                        <Trash2 className="h-4 w-4" />
                        <span className="text-xs tracking-wide uppercase">
                          {tier.label}
                        </span>
                      </div>
                    ) : (
                      <span>{tier.label}</span>
                    )}
                  </button>

                  <div className="flex-1 flex flex-wrap items-center gap-2.5 p-2.5">
                    {items.length === 0 && tier.isDump && !isAttracted && (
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
                            setDragState({ id: item.id, fromTier: tier.id })
                          }
                          onDragEnd={clearDrag}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragState && hoveredTier !== tier.id) {
                              setHoveredTier(tier.id);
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
                          onDrop={(e) => handleDropOnCard(tier.id, item.id, e)}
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
                                moveWithinTier(tier.id, item.id, -1);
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
                                moveWithinTier(tier.id, item.id, 1);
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
                      dragState?.fromTier !== tier.id &&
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
              </div>
            );
          })}
        </div>

        {/* Single-Row Random Pool + Quick Search / Filter */}
        <div className="relative space-y-3 pt-2 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-xs sm:text-sm text-[var(--muted)] tabular-nums">
              {remainingPool.length > 0
                ? `${remainingPool.length} remaining in deck · ${totalRankedCount} ranked`
                : `All ${catalog.length} titles ranked!`}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted)]" />
                <input
                  type="search"
                  value={deckSearch}
                  onChange={(e) => setDeckSearch(e.target.value)}
                  placeholder="Find title..."
                  aria-label="Filter deck titles"
                  className="w-36 sm:w-44 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] pl-8 pr-3 py-1 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="inline-flex items-center rounded-full border border-[var(--border)] p-0.5 text-[11px]">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "movie", label: "Movies" },
                    { id: "series", label: "Series" },
                    { id: "xmen", label: "X-Men" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDeckFilter(tab.id)}
                    className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
                      deckFilter === tab.id
                        ? "bg-[var(--accent)] text-white font-semibold"
                        : "text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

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

          {visibleRow.length > 0 ? (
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
                const brushLabel = activeBrushTier?.label ?? effectiveBrushId;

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
                    title={`Assign ${item.title} to ${brushLabel}`}
                    aria-label={`Assign ${item.title} to ${brushLabel}`}
                    onClick={() => assignToTier(item.id, effectiveBrushId)}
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
          ) : (
            remainingPool.length > 0 && (
              <p className="py-4 text-center text-xs text-[var(--muted)]">
                No remaining titles match &ldquo;{deckSearch || deckFilter}&rdquo;.
              </p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
