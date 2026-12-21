"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { Check, Film, Layers, Sparkles, Tv, ZoomIn } from "lucide-react";
import {
  ORDER_MODE_DETAILS,
  sortByReleaseDate,
  type EnrichedMcuTitle,
} from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { useWatchStore, type OrderMode } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger, Flip);

const emptySubscribe = () => () => {};

type ZoomLevel = "phase" | "year" | "everything";

const ZOOM_WIDTHS: Record<ZoomLevel, number> = {
  phase: 260,
  year: 175,
  everything: 112,
};

const PHASE_COLORS: Record<number, string> = {
  1: "#c83e37",
  2: "#3b82c4",
  3: "#8b5cf6",
  4: "#14b8a6",
  5: "#d97724",
  6: "#db2777",
};

interface TimelineScrubberProps {
  catalog: EnrichedMcuTitle[];
  selectedId: string | null;
  onSelectTitle: (title: EnrichedMcuTitle) => void;
}

export function TimelineScrubber({
  catalog,
  selectedId,
  onSelectTitle,
}: TimelineScrubberProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackViewportRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });

  const [zoom, setZoom] = useState<ZoomLevel>("year");
  const [scrollRatio, setScrollRatio] = useState(0);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const orderMode = useWatchStore((s) => s.orderMode);
  const setOrderMode = useWatchStore((s) => s.setOrderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const progressById = useWatchStore((s) => s.progressById);
  const { prefersReducedMotion } = useSmoothScroll();

  const orderedTitles = useMemo(() => {
    const main = catalog.filter((t) => !t.isLegacy && !t.isXMen);
    if (orderMode === "chronological") {
      return [...main].sort(
        (a, b) => a.chronologicalIndex - b.chronologicalIndex
      );
    }
    if (orderMode === "essential") {
      return main
        .filter((t) => t.watchPriority === "essential")
        .sort(sortByReleaseDate);
    }
    if (orderMode === "character" && characterFilter !== "all") {
      return main
        .filter((t) => t.characters.includes(characterFilter))
        .sort(sortByReleaseDate);
    }
    return [...main].sort(sortByReleaseDate);
  }, [catalog, orderMode, characterFilter]);

  const handleOrderChange = (mode: OrderMode) => {
    if (!prefersReducedMotion && trackViewportRef.current) {
      flipStateRef.current = Flip.getState(
        trackViewportRef.current.querySelectorAll(".scrubber-clip")
      );
    }
    setOrderMode(mode);
  };

  useLayoutEffect(() => {
    if (!flipStateRef.current || prefersReducedMotion) return;
    const state = flipStateRef.current;
    flipStateRef.current = null;
    Flip.from(state, {
      duration: 0.65,
      ease: "expo.out",
      stagger: 0.012,
      simple: true,
    });
  }, [orderMode, characterFilter, zoom, prefersReducedMotion]);

  useEffect(() => {
    if (!sectionRef.current || !playheadRef.current || prefersReducedMotion)
      return;

    const ctx = gsap.context(() => {
      const timelineSection = document.querySelector("#sacred-timeline");
      if (!timelineSection) return;

      ScrollTrigger.create({
        trigger: timelineSection,
        start: "top 75%",
        end: "bottom 75%",
        onUpdate: (self) => {
          if (playheadRef.current) {
            playheadRef.current.style.left = `${(self.progress * 100).toFixed(2)}%`;
          }
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const moviesTrack = useMemo(
    () => orderedTitles.filter((t) => t.type === "movie"),
    [orderedTitles]
  );
  const seriesTrack = useMemo(
    () => orderedTitles.filter((t) => t.type === "series"),
    [orderedTitles]
  );
  const specialsTrack = useMemo(
    () =>
      orderedTitles.filter(
        (t) =>
          t.type === "special" || t.type === "animated" || t.type === "short"
      ),
    [orderedTitles]
  );

  const slotWidth = ZOOM_WIDTHS[zoom];
  const maxTrackCount = Math.max(
    moviesTrack.length,
    seriesTrack.length,
    specialsTrack.length,
    6
  );
  const canvasWidth = Math.max(maxTrackCount * (slotWidth + 14) + 120, 960);

  const rulerYears = useMemo(() => {
    const years = Array.from(
      new Set(orderedTitles.map((t) => t.year).filter((y) => y !== "TBA"))
    );
    return years.length > 0 ? years : ["2008", "2012", "2019", "2024", "2026"];
  }, [orderedTitles]);

  const handleViewportScroll = () => {
    const el = trackViewportRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    setScrollRatio(el.scrollLeft / maxScroll);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackViewportRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !trackViewportRef.current) return;
    const delta = e.clientX - dragRef.current.startX;
    trackViewportRef.current.scrollLeft = dragRef.current.scrollLeft - delta;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackViewportRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    el.scrollTo({
      left: ratio * (el.scrollWidth - el.clientWidth),
      behavior: "smooth",
    });
  };

  const renderTrack = (
    label: string,
    icon: React.ReactNode,
    items: EnrichedMcuTitle[]
  ) => (
    <div className="flex items-stretch border-b border-[var(--border)] last:border-b-0">
      <div className="sticky left-0 z-20 w-36 sm:w-44 shrink-0 border-r border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-3 flex items-center gap-2">
        {icon}
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text)] truncate">
            {label}
          </p>
          <p className="font-mono text-[9px] text-[var(--muted)]">
            {items.length} titles
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3.5 px-4 py-3">
        {items.map((item) => {
          const isWatched = mounted
            ? Boolean(progressById[item.id]?.watched)
            : false;
          const isSelected = selectedId === item.id;
          const phaseColor = PHASE_COLORS[item.phase] ?? "#c83e37";

          return (
            <button
              key={item.id}
              type="button"
              data-flip-id={item.id}
              onClick={() => onSelectTitle(item)}
              style={{
                width: `${slotWidth}px`,
                borderColor: isSelected ? "var(--holo-text)" : `${phaseColor}55`,
              }}
              className={`scrubber-clip group relative shrink-0 flex items-center gap-2.5 rounded-xl border bg-[var(--surface)] p-2 text-left transition-colors hover:border-[var(--accent)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
            >
              <div className="w-9 shrink-0">
                <PosterArt title={item} compact watched={isWatched} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 font-mono text-[9px] uppercase text-[var(--muted)]">
                  <span style={{ color: phaseColor }}>P{item.phase}</span>
                  <span>{item.year}</span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[var(--text)] truncate">
                  {item.title}
                </p>
                {isWatched && (
                  <span className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[9px] text-[var(--watched-text)]">
                    <Check className="h-2.5 w-2.5" />
                    Seen
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      id="timeline-scrubber"
      ref={sectionRef}
      aria-label="Multi-track timeline scrubber"
      className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10 py-14"
    >
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--card-solid)] overflow-hidden shadow-[0_20px_50px_-24px_rgba(15,23,42,0.18)]">
        {/* Top Scrubber Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
              Multi-Track Scrubber · {ORDER_MODE_DETAILS[orderMode].label}
            </p>
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl uppercase text-[var(--text)]">
              Sacred Timeline Studio
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {ORDER_MODE_DETAILS[orderMode].headline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Order Switcher (triggers GSAP Flip) */}
            <div
              role="group"
              aria-label="Timeline ordering"
              className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-1"
            >
              {(["release", "chronological", "essential", "character"] as const).map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleOrderChange(mode)}
                    className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                      orderMode === mode
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {mode}
                  </button>
                )
              )}
            </div>

            {/* Zoom Controls */}
            <div
              role="group"
              aria-label="Zoom level"
              className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-1"
            >
              <ZoomIn className="ml-2 h-3.5 w-3.5 text-[var(--muted)]" />
              {(["phase", "year", "everything"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setZoom(level)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                    zoom === level
                      ? "bg-[var(--text)] text-[var(--bg)]"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Horizontal Scrollable & Draggable Tracks */}
        <div
          ref={trackViewportRef}
          onScroll={handleViewportScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="relative overflow-x-auto select-none cursor-grab active:cursor-grabbing"
        >
          <div style={{ width: `${canvasWidth}px` }} className="relative">
            {/* Playhead tied to scroll position */}
            <div
              ref={playheadRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-30 w-[1.5px] bg-[var(--accent)]"
              style={{
                left: "0%",
                boxShadow: "0 0 12px var(--glow)",
              }}
            >
              <span className="absolute top-1 -left-1.5 h-3 w-3 rounded-full bg-[var(--accent)]" />
            </div>

            {/* Top Year Ruler */}
            <div className="flex items-center border-b border-[var(--border)] bg-[var(--surface-elevated)]/60">
              <div className="sticky left-0 z-20 w-36 sm:w-44 shrink-0 border-r border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                Drag / Scroll →
              </div>
              <div className="flex-1 flex items-center justify-between px-6 py-2 font-mono text-[10px] text-[var(--muted)]">
                {rulerYears.map((yr) => (
                  <span key={yr} className="flex items-center gap-1.5">
                    <span className="h-2 w-[1px] bg-[var(--border)]" />
                    {yr}
                  </span>
                ))}
              </div>
            </div>

            {renderTrack(
              "Movies",
              <Film className="h-4 w-4 text-[var(--accent)] shrink-0" />,
              moviesTrack
            )}
            {renderTrack(
              "Disney+ Series",
              <Tv className="h-4 w-4 text-[var(--holo-text)] shrink-0" />,
              seriesTrack
            )}
            {renderTrack(
              "Specials & Animated",
              <Sparkles className="h-4 w-4 text-[var(--accent-secondary)] shrink-0" />,
              specialsTrack
            )}
          </div>
        </div>

        {/* Mini-Map Footer */}
        <div className="border-t border-[var(--border)] px-5 py-3 flex items-center justify-between gap-4 bg-[var(--surface-elevated)]/50">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Mini-Map</span>
          </div>

          <div
            onClick={handleMinimapClick}
            role="slider"
            aria-label="Timeline scrubber minimap"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(scrollRatio * 100)}
            tabIndex={0}
            className="relative flex-1 max-w-md h-3 rounded-full border border-[var(--border)] bg-black/20 overflow-hidden cursor-pointer"
          >
            <div
              className="absolute top-0 bottom-0 w-1/4 rounded-full bg-[var(--accent)]/60 transition-[left] duration-75"
              style={{ left: `${scrollRatio * 75}%` }}
            />
          </div>

          <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
            {orderedTitles.length} clips
          </span>
        </div>
      </div>
    </section>
  );
}
