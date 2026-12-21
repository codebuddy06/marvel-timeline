"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check, ChevronDown, Maximize2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { CHARACTER_PATHS, type EnrichedMcuTitle } from "@/lib/mcu";
import { PosterCard3D } from "@/components/posters/PosterCard3D";
import { PhaseTitleCard } from "@/components/timeline/PhaseTitleCard";
import { useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => { };

const PHASE_ACCENTS: Record<
  number,
  {
    label: string;
    years: string;
    darkAccent: string;
    darkSecondary: string;
    lightAccent: string;
    lightSecondary: string;
    glow: string;
    lightGlow: string;
  }
> = {
  1: {
    label: "Phase 1",
    years: "2008 – 2012",
    darkAccent: "#c83e37",
    darkSecondary: "#d4a34a",
    lightAccent: "#c8232c",
    lightSecondary: "#d97706",
    glow: "rgba(200, 62, 55, 0.3)",
    lightGlow: "rgba(200, 35, 44, 0.22)",
  },
  2: {
    label: "Phase 2",
    years: "2013 – 2015",
    darkAccent: "#3b82c4",
    darkSecondary: "#6366f1",
    lightAccent: "#0369a1",
    lightSecondary: "#4f46e5",
    glow: "rgba(59, 130, 196, 0.28)",
    lightGlow: "rgba(3, 105, 161, 0.22)",
  },
  3: {
    label: "Phase 3",
    years: "2016 – 2019",
    darkAccent: "#8b5cf6",
    darkSecondary: "#ec4899",
    lightAccent: "#6d28d9",
    lightSecondary: "#c026d3",
    glow: "rgba(139, 92, 246, 0.3)",
    lightGlow: "rgba(109, 40, 217, 0.22)",
  },
  4: {
    label: "Phase 4",
    years: "2021 – 2022",
    darkAccent: "#14b8a6",
    darkSecondary: "#06b6d4",
    lightAccent: "#0f766e",
    lightSecondary: "#0284c7",
    glow: "rgba(20, 184, 166, 0.28)",
    lightGlow: "rgba(15, 118, 110, 0.22)",
  },
  5: {
    label: "Phase 5",
    years: "2023 – 2025",
    darkAccent: "#d97724",
    darkSecondary: "#eab308",
    lightAccent: "#c2410c",
    lightSecondary: "#d97706",
    glow: "rgba(217, 119, 36, 0.28)",
    lightGlow: "rgba(194, 65, 12, 0.22)",
  },
  6: {
    label: "Phase 6 · Doomsday Horizon",
    years: "2025 – 2027",
    darkAccent: "#db2777",
    darkSecondary: "#818cf8",
    lightAccent: "#be185d",
    lightSecondary: "#4f46e5",
    glow: "rgba(219, 39, 119, 0.32)",
    lightGlow: "rgba(190, 24, 93, 0.22)",
  },
};

const FLAGSHIP_BY_PHASE: Record<number, string> = {
  1: "the-avengers",
  2: "captain-america-the-winter-soldier",
  3: "avengers-endgame",
  4: "spider-man-no-way-home",
  5: "deadpool-and-wolverine",
  6: "avengers-doomsday",
};

interface SacredTimelineProps {
  catalog: EnrichedMcuTitle[];
  selectedId: string | null;
  onSelectTitle: (title: EnrichedMcuTitle) => void;
  onExpandModal: (title: EnrichedMcuTitle) => void;
}

export function SacredTimeline({
  catalog,
  selectedId,
  onSelectTitle,
  onExpandModal,
}: SacredTimelineProps) {
  const containerRef = useRef<HTMLElement>(null);
  const spineLineRef = useRef<HTMLDivElement>(null);
  const [legacyOpen, setLegacyOpen] = useState(false);
  const [xmenOpen, setXmenOpen] = useState(true);
  const [hoveredBackdrop, setHoveredBackdrop] = useState<string | null>(null);
  const [activePhaseNum, setActivePhaseNum] = useState(1);
  const [openPhase, setOpenPhase] = useState<number | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const themeRef = useRef(useWatchStore.getState().theme);
  const activePhaseRef = useRef(activePhaseNum);
  const orderMode = useWatchStore((s) => s.orderMode);
  const setOrderMode = useWatchStore((s) => s.setOrderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const setCharacterFilter = useWatchStore((s) => s.setCharacterFilter);
  const progressById = useWatchStore((s) => s.progressById);
  const snappedIds = useWatchStore((s) => s.snappedIds);
  const toggleWatched = useWatchStore((s) => s.toggleWatched);
  const { prefersReducedMotion, scrollTo } = useSmoothScroll();

  useEffect(() => {
    if (openPhase === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPhase(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openPhase]);

  const mainTitles = useMemo(
    () => catalog.filter((item) => !item.isLegacy && !item.isXMen),
    [catalog]
  );
  const xmenTitles = useMemo(
    () =>
      catalog
        .filter((item) => item.isXMen)
        .sort((a, b) =>
          orderMode === "chronological"
            ? a.chronologicalIndex - b.chronologicalIndex
            : a.releaseDate.localeCompare(b.releaseDate)
        ),
    [catalog, orderMode]
  );
  const legacyTitles = useMemo(
    () => catalog.filter((item) => item.isLegacy),
    [catalog]
  );

  const orderedTitles = useMemo(() => {
    const list = [...mainTitles];
    if (orderMode === "chronological") {
      return list.sort((a, b) => a.chronologicalIndex - b.chronologicalIndex);
    }
    if (orderMode === "essential") {
      return list.filter((item) => item.watchPriority === "essential");
    }
    if (orderMode === "character" && characterFilter !== "all") {
      return list.filter((item) => item.characters.includes(characterFilter));
    }
    return list;
  }, [mainTitles, orderMode, characterFilter]);

  const groupedPhases = useMemo(() => {
    const phases: Array<{ phase: number; items: EnrichedMcuTitle[] }> = [];
    for (const phaseNum of [1, 2, 3, 4, 5, 6]) {
      const items = orderedTitles.filter((t) => t.phase === phaseNum);
      if (items.length > 0) {
        phases.push({ phase: phaseNum, items });
      }
    }
    return phases;
  }, [orderedTitles]);

  const applyAccent = (phaseNum: number, mode = themeRef.current) => {
    const root = document.documentElement;
    const palette = PHASE_ACCENTS[phaseNum] ?? PHASE_ACCENTS[1];
    const isDark = mode === "dark-cosmic";
    const accent = isDark ? palette.darkAccent : palette.lightAccent;
    const secondary = isDark ? palette.darkSecondary : palette.lightSecondary;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-secondary", secondary);
    root.style.setProperty("--glow", isDark ? palette.glow : palette.lightGlow);
    root.style.setProperty(
      "--phase-tint",
      isDark ? `${palette.darkAccent}22` : `${palette.lightAccent}18`
    );
    root.style.setProperty(
      "--phase-tint-2",
      isDark ? `${palette.darkSecondary}16` : `${palette.lightSecondary}14`
    );
  };

  // Subscribe directly to store theme so toggling themes never re-renders all 88 timeline cards
  useEffect(() => {
    const syncTheme = (nextTheme: typeof themeRef.current) => {
      themeRef.current = nextTheme;
      applyAccent(activePhaseRef.current, nextTheme);
    };
    syncTheme(useWatchStore.getState().theme);
    const unsub = useWatchStore.subscribe((state, prev) => {
      if (state.theme !== prev.theme) {
        syncTheme(state.theme);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      if (spineLineRef.current && !prefersReducedMotion) {
        const dots = Array.from(
          containerRef.current?.querySelectorAll<HTMLButtonElement>(
            "[data-spine-dot]"
          ) ?? []
        );

        let dotThresholds: number[] = [];

        const measureDots = () => {
          if (!spineLineRef.current) return;
          const spineRect = spineLineRef.current.parentElement?.getBoundingClientRect();
          if (!spineRect || spineRect.height <= 0) return;
          dotThresholds = dots.map((dot) => {
            const rect = dot.getBoundingClientRect();
            const dotCenter = rect.top + rect.height / 2;
            return (dotCenter - spineRect.top) / spineRect.height;
          });
        };

        const syncDotsToLine = (progress: number) => {
          for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            const threshold = dotThresholds[i] ?? 1;
            const reached = progress >= threshold;
            const wasLit = dot.dataset.lit === "1";
            if (reached === wasLit) continue;

            dot.dataset.lit = reached ? "1" : "0";
            const color = dot.dataset.phaseColor ?? "var(--accent)";
            const glow = dot.dataset.phaseGlow ?? "var(--glow)";
            const watched = dot.dataset.watched === "1";
            const selected = dot.dataset.selected === "1";

            if (reached) {
              dot.style.backgroundColor = color;
              dot.style.boxShadow = `0 0 6px 0px ${color}`;
              dot.style.transform = "";
            } else {
              dot.style.backgroundColor = watched ? color : "var(--card-solid)";
              dot.style.boxShadow = selected ? `0 0 8px 0px ${glow}` : "none";
              dot.style.transform = "";
            }
          }
        };

        measureDots();

        gsap.fromTo(
          spineLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 65%",
              end: "bottom 75%",
              scrub: true,
              onRefresh: measureDots,
              onUpdate: (self) => syncDotsToLine(self.progress),
            },
          }
        );
      }

      [1, 2, 3, 4, 5, 6].forEach((phaseNum) => {
        const anchor = document.querySelector(`#timeline-phase-${phaseNum}`);
        if (!anchor) return;
        ScrollTrigger.create({
          trigger: anchor,
          start: "top 55%",
          end: "bottom 45%",
          onEnter: () => {
            activePhaseRef.current = phaseNum;
            setActivePhaseNum(phaseNum);
            applyAccent(phaseNum);
          },
          onEnterBack: () => {
            activePhaseRef.current = phaseNum;
            setActivePhaseNum(phaseNum);
            applyAccent(phaseNum);
          },
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion, groupedPhases.length]);

  const activeBackdropUrl = useMemo(() => {
    if (hoveredBackdrop) return hoveredBackdrop;
    if (selectedId) {
      const sel = catalog.find((t) => t.id === selectedId);
      if (sel?.backdropUrl) return sel.backdropUrl;
    }
    const phaseMatch = mainTitles.find(
      (t) => t.phase === activePhaseNum && t.backdropUrl
    );
    return phaseMatch?.backdropUrl ?? null;
  }, [hoveredBackdrop, selectedId, catalog, mainTitles, activePhaseNum]);

  let globalIndex = 0;

  return (
    <section
      id="sacred-timeline"
      ref={containerRef}
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 pb-28"
    >
      {/* Full-bleed sticky TMDB backdrop strictly bounded vertically inside SacredTimeline */}
      {activeBackdropUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-screen z-0 overflow-clip"
        >
          <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
            <div className="relative h-full w-full">
              <Image
                src={activeBackdropUrl}
                alt=""
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover transition-opacity duration-500"
                style={{ opacity: "var(--card-backdrop-op)" }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse 85% 75% at 50% 45%, transparent 15%, var(--bg) 82%), linear-gradient(180deg, var(--bg) 0%, transparent 18%, transparent 82%, var(--bg) 100%)",
                }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Sticky Order Mode Sub-Bar inside Timeline */}
      <div className="sticky top-20 z-30 mb-10 flex items-center justify-center">
        <div
          role="group"
          aria-label="Timeline watch order"
          className="inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-1"
          style={{ boxShadow: "var(--pill-shadow)" }}
        >
          {(["release", "chronological", "essential", "character"] as const).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setOrderMode(mode)}
                className={`shrink-0 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[12px] sm:text-[14px] font-medium capitalize transition-colors cursor-pointer ${orderMode === mode
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
              >
                {mode}
              </button>
            )
          )}
        </div>
      </div>

      {/* Character Path Filter Bar when Character mode is active */}
      {orderMode === "character" && (
        <div className="relative z-20 mb-10 flex flex-wrap items-center justify-center gap-2">
          {CHARACTER_PATHS.map((cp) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => setCharacterFilter(cp.id)}
              className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${characterFilter === cp.id
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
            >
              {cp.label}
            </button>
          ))}
        </div>
      )}

      {/* Continuous Vertical Sacred Timeline Spine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-7 md:left-1/2 top-0 bottom-20 -translate-x-1/2 w-[2px] bg-[var(--border)]"
      >
        <div
          ref={spineLineRef}
          className="h-full w-full origin-top bg-gradient-to-b from-[var(--accent)] via-[var(--accent-secondary)] to-[var(--accent)]"
          style={{
            boxShadow: "0 0 12px var(--glow)",
          }}
        />
      </div>

      <div className="relative z-10 space-y-16 sm:space-y-24 pt-6">
        {groupedPhases.map(({ phase, items }) => {
          const meta = PHASE_ACCENTS[phase];
          const phaseColor = `var(--phase-${phase})`;

          const flagship =
            catalog.find((t) => t.id === FLAGSHIP_BY_PHASE[phase]) ?? items[0];

          return (
            <div
              key={phase}
              id={`timeline-phase-${phase}`}
              className="relative space-y-10 sm:space-y-14"
            >
              <PhaseTitleCard phase={phase} flagship={flagship} />

              {/* Phase Marker sitting cleanly on the spine */}
              <div className="relative flex items-center md:justify-center pl-10 md:pl-0">
                <button
                  type="button"
                  onClick={() => setOpenPhase(phase)}
                  aria-label={`Open ${meta.label} movies and series`}
                  className="inline-flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-5 py-2 hover:border-[var(--accent)] transition-colors cursor-pointer"
                  style={{
                    boxShadow: `0 0 24px -10px ${meta.glow}`,
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: phaseColor }}
                  />
                  <span className="font-display text-lg sm:text-xl uppercase tracking-wider text-[var(--text)]">
                    {meta.label}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    {meta.years}
                  </span>
                </button>
              </div>

              {/* Alternating Left / Right Movie Nodes */}
              <div className="space-y-8 sm:space-y-12">
                {items.map((item) => {
                  const isLeft = globalIndex % 2 === 0;
                  globalIndex++;
                  const isWatched = mounted
                    ? Boolean(progressById[item.id]?.watched)
                    : false;
                  const isSnapped =
                    mounted && !isWatched && snappedIds.includes(item.id);
                  const isSelected = selectedId === item.id;

                  return (
                    <div
                      key={item.id}
                      id={`timeline-card-${item.id}`}
                      className="timeline-node-card relative grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] items-center gap-4 pl-12 md:pl-0"
                    >
                      {/* Center Spine Node Dot */}
                      <div className="absolute left-7 -translate-x-1/2 md:static md:translate-x-0 md:order-2 flex items-center justify-center">
                        <button
                          type="button"
                          data-spine-dot
                          data-phase-color={phaseColor}
                          data-phase-glow={meta.glow}
                          data-watched={isWatched ? "1" : "0"}
                          data-selected={isSelected ? "1" : "0"}
                          onClick={() => onSelectTitle(item)}
                          aria-label={`Inspect ${item.title}`}
                          className="relative z-10 h-3.5 w-3.5 rounded-full border-2 transition-all duration-300 hover:scale-125 cursor-pointer"
                          style={{
                            borderColor: phaseColor,
                            backgroundColor: isWatched
                              ? phaseColor
                              : "var(--card-solid)",
                            boxShadow: isSelected
                              ? `0 0 8px 0px ${phaseColor}`
                              : "none",
                          }}
                        />
                      </div>

                      {/* Movie Card */}
                      <div
                        className={
                          isLeft ? "md:order-1 md:pr-4" : "md:order-3 md:pl-4"
                        }
                      >
                        <article
                          onClick={() => onSelectTitle(item)}
                          onPointerEnter={() =>
                            item.backdropUrl && setHoveredBackdrop(item.backdropUrl)
                          }
                          onPointerLeave={() => setHoveredBackdrop(null)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectTitle(item);
                            }
                          }}
                          className={`group relative overflow-hidden flex items-center gap-4 rounded-2xl border p-3.5 sm:p-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--holo-text)] ${isSnapped ? "opacity-25 scale-[0.97]" : ""
                            } ${isSelected
                              ? "border-[var(--holo-text)] bg-[var(--surface-elevated)] shadow-[0_14px_32px_-12px_var(--holo)]"
                              : "border-[var(--border)] bg-[var(--card-solid)] hover:border-[var(--accent)]"
                            }`}
                          style={{
                            boxShadow: isSelected ? undefined : "var(--card-shadow)",
                          }}
                        >
                          {item.backdropUrl && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-20"
                              style={{ opacity: "var(--card-backdrop-op)" }}
                            >
                              <Image
                                src={item.backdropUrl}
                                alt=""
                                fill
                                sizes="(max-width: 768px) 90vw, 460px"
                                loading="lazy"
                                className="object-cover object-center"
                              />
                              <div className="absolute inset-0 bg-gradient-to-r from-[var(--card-solid)] via-[var(--card-solid)]/85 to-transparent" />
                            </div>
                          )}
                          <div className="relative z-10 w-16 sm:w-20 shrink-0">
                            <PosterCard3D
                              title={item}
                              compact
                              watched={isWatched}
                              phaseColor={phaseColor}
                            />
                          </div>

                          <div className="relative z-10 min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                              <span>
                                {item.year} · {item.type}
                                {!item.isReleased ? " · Upcoming" : ""}
                              </span>
                              <span className="capitalize">
                                {item.watchPriority}
                              </span>
                            </div>

                            <h3 className="font-display text-xl sm:text-2xl uppercase leading-tight text-[var(--text)] truncate">
                              {item.title}
                            </h3>

                            <p className="text-xs text-[var(--muted)] line-clamp-2">
                              {item.spoilerFreeBlurb}
                            </p>

                            <div className="pt-1.5 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleWatched(item.id);
                                  onSelectTitle(item);
                                }}
                                aria-pressed={isWatched}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${isWatched
                                  ? "border-emerald-500/45 bg-emerald-500/15 text-[var(--watched-text)]"
                                  : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)]"
                                  }`}
                              >
                                <Check className="h-3 w-3" />
                                <span>
                                  {isWatched ? "Watched" : "Mark Watched"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onExpandModal(item);
                                }}
                                aria-label={`Open full details for ${item.title}`}
                                className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                <Maximize2 className="h-3 w-3" />
                                <span className="hidden sm:inline">Details</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      </div>

                      <div
                        aria-hidden="true"
                        className={`hidden md:block ${isLeft ? "md:order-3" : "md:order-1"
                          }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* X-Men Universe (Earth-10005 & Animated '92) */}
        {xmenTitles.length > 0 && (
          <div id="xmen-universe" className="relative z-10 mx-auto max-w-4xl pt-8">
            <button
              type="button"
              onClick={() => setXmenOpen((o) => !o)}
              aria-expanded={xmenOpen}
              className="w-full flex items-center justify-between rounded-2xl border border-amber-500/35 bg-[var(--card-solid)] px-6 py-4 text-left hover:border-amber-500 transition-colors cursor-pointer"
              style={{ boxShadow: "var(--card-shadow)" }}
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--warn-text)]">
                  Parallel Universe · {xmenTitles.length} Films &amp; Series
                </p>
                <p className="mt-1 font-display text-2xl uppercase text-[var(--text)]">
                  X-Men Universe (Earth-10005 &amp; Animated &apos;92)
                </p>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-[var(--warn-text)] transition-transform duration-300 ${xmenOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {xmenOpen && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {xmenTitles.map((item) => {
                  const isWatched = mounted
                    ? Boolean(progressById[item.id]?.watched)
                    : false;
                  return (
                    <article
                      key={item.id}
                      onClick={() => onSelectTitle(item)}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 hover:border-amber-400 transition-colors cursor-pointer"
                    >
                      <div className="w-16 shrink-0">
                        <PosterCard3D
                          title={item}
                          compact
                          watched={isWatched}
                          phaseColor="#facc15"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                          {item.year} · {item.type}
                          {item.episodes ? ` · ${item.episodes} eps` : ""}
                        </p>
                        <h4 className="font-display text-lg uppercase text-[var(--text)] truncate">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-[var(--muted)] line-clamp-1">
                          {item.spoilerFreeBlurb}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWatched(item.id);
                            }}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase cursor-pointer ${isWatched
                              ? "border-emerald-500/45 bg-emerald-500/15 text-[var(--watched-text)]"
                              : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                              }`}
                          >
                            <Check className="h-3 w-3" />
                            <span>{isWatched ? "Watched" : "Mark Watched"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onExpandModal(item);
                            }}
                            className="ml-auto font-mono text-[10px] uppercase text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Collapsed Legacy / Optional Group */}
        {legacyTitles.length > 0 && (
          <div className="relative z-10 mx-auto max-w-4xl pt-8">
            <button
              type="button"
              onClick={() => setLegacyOpen((o) => !o)}
              aria-expanded={legacyOpen}
              className="w-full flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-4 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                  Collapsed Archive · {legacyTitles.length} Series
                </p>
                <p className="mt-1 font-display text-2xl uppercase text-[var(--text)]">
                  Legacy / Optional (Defenders &amp; Agents of S.H.I.E.L.D.)
                </p>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-[var(--muted)] transition-transform duration-300 ${legacyOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {legacyOpen && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {legacyTitles.map((item) => {
                  const isWatched = mounted
                    ? Boolean(progressById[item.id]?.watched)
                    : false;
                  return (
                    <article
                      key={item.id}
                      onClick={() => onSelectTitle(item)}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 hover:border-[var(--accent)] transition-colors cursor-pointer"
                    >
                      <div className="w-16 shrink-0">
                        <PosterCard3D
                          title={item}
                          compact
                          watched={isWatched}
                          phaseColor="#8b5cf6"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                          {item.year} · {item.episodes ?? 0} eps
                        </p>
                        <h4 className="font-display text-lg uppercase text-[var(--text)] truncate">
                          {item.title}
                        </h4>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWatched(item.id);
                          }}
                          className="mt-2 inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          <span>{isWatched ? "Watched" : "Mark Watched"}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rectangular Phase Overview Box (Movies & Series in Poster Form) */}
      <AnimatePresence>
        {openPhase !== null && (() => {
          const group = groupedPhases.find((g) => g.phase === openPhase);
          const meta = PHASE_ACCENTS[openPhase];
          if (!group || !meta) return null;
          const phaseColor = `var(--phase-${openPhase})`;
          const watchedInPhase = mounted
            ? group.items.filter((t) => progressById[t.id]?.watched).length
            : 0;

          return (
            <motion.div
              key={`phase-box-${openPhase}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-label={`${meta.label} titles`}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-6"
              onClick={() => setOpenPhase(null)}
            >
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-2xl"
              >
                {/* Rectangular Header */}
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-5 sm:px-7 py-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: phaseColor }}
                    />
                    <div>
                      <div className="flex items-baseline gap-3">
                        <h3 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-[var(--text)]">
                          {meta.label}
                        </h3>
                        <span className="font-mono text-xs sm:text-sm text-[var(--muted)] tabular-nums">
                          {meta.years}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--muted)]">
                        {group.items.length} titles · {watchedInPhase} watched
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenPhase(null)}
                    aria-label={`Close ${meta.label} list`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Scrollable Poster Grid */}
                <div className="overflow-y-auto p-5 sm:p-7">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                    {group.items.map((item) => {
                      const isWatched = mounted
                        ? Boolean(progressById[item.id]?.watched)
                        : false;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setOpenPhase(null);
                            scrollTo(`#timeline-card-${item.id}`, -96);
                            onSelectTitle(item);
                          }}
                          className="group flex flex-col text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[8px]"
                        >
                          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--surface)] transition-transform duration-200 group-hover:scale-[1.03]">
                            {item.posterUrl ? (
                              <Image
                                src={item.posterUrl}
                                alt={`${item.title} poster`}
                                fill
                                sizes="(max-width: 640px) 45vw, 200px"
                                className={`object-cover transition-all duration-300 ${isWatched
                                  ? "saturate-100 brightness-100"
                                  : "saturate-75 brightness-90 group-hover:saturate-100 group-hover:brightness-100"
                                  }`}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center p-3 text-center font-display text-sm uppercase text-[var(--muted)]">
                                {item.title}
                              </div>
                            )}

                            {isWatched && (
                              <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-[6px] bg-emerald-600/90 px-2 py-0.5 font-mono text-[10px] font-medium text-white shadow">
                                <Check className="h-3 w-3" />
                                Watched
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-sm font-medium text-[var(--text)] line-clamp-1 group-hover:text-[var(--accent)] transition-colors">
                            {item.title}
                          </p>
                          <p className="font-mono text-xs text-[var(--muted)] tabular-nums">
                            {item.year} ·{" "}
                            {item.type === "movie"
                              ? "Film"
                              : item.type === "series"
                                ? "Series"
                                : item.type === "special"
                                  ? "Special"
                                  : "Animated"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </section>
  );
}
