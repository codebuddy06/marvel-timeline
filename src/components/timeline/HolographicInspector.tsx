"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Maximize2,
  RotateCcw,
  Tv,
  X,
} from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { defaultTitleProgress, useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

interface HolographicInspectorProps {
  title: EnrichedMcuTitle | null;
  allTitles: EnrichedMcuTitle[];
  onSelectTitle: (title: EnrichedMcuTitle) => void;
  onExpandModal: (title: EnrichedMcuTitle) => void;
  onClose: () => void;
}

const APPLE_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

export function HolographicInspector({
  title,
  allTitles,
  onSelectTitle,
  onExpandModal,
  onClose,
}: HolographicInspectorProps) {
  const progressById = useWatchStore((s) => s.progressById);
  const orderMode = useWatchStore((s) => s.orderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const toggleWatched = useWatchStore((s) => s.toggleWatched);
  const toggleWatchlist = useWatchStore((s) => s.toggleWatchlist);
  const setRating = useWatchStore((s) => s.setRating);
  const incrementRewatch = useWatchStore((s) => s.incrementRewatch);
  const toggleCreditsSeen = useWatchStore((s) => s.toggleCreditsSeen);
  const panelRef = useRef<HTMLElement | null>(null);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    startedInside: boolean;
  } | null>(null);
  const { scrollTo, prefersReducedMotion } = useSmoothScroll();

  useEffect(() => {
    if (!title) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      pointerStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startedInside: Boolean(target && panelRef.current?.contains(target)),
      };
    };

    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      const start = pointerStartRef.current;
      pointerStartRef.current = null;

      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[role="dialog"]')) return;
      if (start?.startedInside) return;
      if (
        start &&
        (e.clientX !== 0 || e.clientY !== 0) &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12
      ) {
        return;
      }

      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        onClose();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [title, onClose]);

  const orderedList = useMemo(() => {
    const list = allTitles.filter((t) => !t.isLegacy && !t.isXMen);
    if (orderMode === "chronological") {
      return [...list].sort(
        (a, b) => a.chronologicalIndex - b.chronologicalIndex
      );
    }
    if (orderMode === "essential") {
      return list.filter((item) => item.watchPriority === "essential");
    }
    if (orderMode === "character" && characterFilter !== "all") {
      return list.filter((item) => item.characters.includes(characterFilter));
    }
    return list;
  }, [allTitles, orderMode, characterFilter]);

  const currentIdx = title
    ? orderedList.findIndex((item) => item.id === title.id)
    : -1;
  const prevTitle = currentIdx > 0 ? orderedList[currentIdx - 1] : null;
  const nextTitle =
    currentIdx >= 0 && currentIdx < orderedList.length - 1
      ? orderedList[currentIdx + 1]
      : null;

  const prereqTitles = useMemo(() => {
    if (!title) return [];
    return title.prerequisites
      .map((pid) => allTitles.find((t) => t.id === pid))
      .filter((t): t is EnrichedMcuTitle => Boolean(t));
  }, [title, allTitles]);

  const progress = title
    ? progressById[title.id] ?? defaultTitleProgress()
    : defaultTitleProgress();

  return (
    <AnimatePresence mode="wait">
      {title && (
        <motion.aside
          ref={panelRef}
          key={title.id}
          data-lenis-prevent
          aria-label={`Details for ${title.title}`}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.92, y: 18, x: -12 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, y: 0, x: 0 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.94, y: 14, x: -10 }
          }
          transition={APPLE_SPRING}
          className="fixed left-3 right-3 sm:right-auto sm:left-6 bottom-4 sm:bottom-auto sm:top-24 z-40 sm:w-[404px] max-h-[84vh] overflow-y-auto overflow-x-hidden rounded-[26px] border border-[var(--border)] bg-[var(--surface-elevated)]/95 backdrop-blur-2xl shadow-[0_32px_90px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.14)]"
        >
          {/* Full-bleed Widescreen Backdrop Header */}
          <div className="relative h-36 w-full overflow-hidden bg-black/40">
            {title.backdropUrl ? (
              <Image
                src={title.backdropUrl}
                alt={`${title.title} backdrop`}
                fill
                sizes="404px"
                className="object-cover opacity-80"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background: `linear-gradient(135deg, ${title.posterMeta.bgFrom}, ${title.posterMeta.bgTo})`,
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface-elevated)] via-[var(--surface-elevated)]/45 to-black/35" />

            {/* Top Controls Floating Over Backdrop */}
            <div className="relative z-10 flex items-center justify-between px-4 pt-3.5">
              <button
                type="button"
                onClick={() =>
                  scrollTo(
                    title.isXMen
                      ? "#xmen-universe"
                      : title.isLegacy
                        ? "#sacred-timeline"
                        : `#timeline-phase-${title.phase}`,
                    -64
                  )
                }
                className="rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/90 backdrop-blur-md hover:border-white/50 transition-colors cursor-pointer"
              >
                {title.isXMen
                  ? "X-Men Universe"
                  : title.isLegacy
                    ? "Legacy Series"
                    : `Phase 0${title.phase}`}
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!prevTitle}
                  onClick={() => prevTitle && onSelectTitle(prevTitle)}
                  aria-label="Previous title"
                  className="rounded-full border border-white/15 bg-black/45 p-1.5 text-white/80 hover:text-white disabled:opacity-30 backdrop-blur-md transition-colors cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!nextTitle}
                  onClick={() => nextTitle && onSelectTitle(nextTitle)}
                  aria-label="Next title"
                  className="rounded-full border border-white/15 bg-black/45 p-1.5 text-white/80 hover:text-white disabled:opacity-30 backdrop-blur-md transition-colors cursor-pointer disabled:cursor-default"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onExpandModal(title)}
                  aria-label="Expand full details"
                  title="Full Screen View"
                  className="rounded-full border border-white/15 bg-black/45 p-1.5 text-white/80 hover:text-white backdrop-blur-md transition-colors cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="rounded-full border border-white/15 bg-black/45 p-1.5 text-white/80 hover:text-white backdrop-blur-md transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Staggered Content Body */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="relative -mt-10 px-5 pb-5 space-y-4"
          >
            {/* Poster + Title Lockup */}
            <div className="flex gap-4 items-end">
              <button
                type="button"
                onClick={() => onExpandModal(title)}
                aria-label={`Expand full details for ${title.title}`}
                className="w-20 shrink-0 shadow-2xl transition-transform hover:scale-[1.03] cursor-pointer"
              >
                <PosterArt
                  title={title}
                  compact
                  watched={progress.watched}
                />
              </button>

              <div className="min-w-0 flex-1 pb-0.5 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  {title.releaseDate} · {title.platform}
                </p>
                <h3 className="font-display text-2xl sm:text-[28px] uppercase leading-[0.95] text-[var(--text)]">
                  {title.title}
                </h3>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--muted)] pt-0.5">
                  <span className="inline-flex items-center gap-1 text-[var(--text)]">
                    {title.type === "movie" ? (
                      <Film className="h-3 w-3 text-[var(--accent)]" />
                    ) : (
                      <Tv className="h-3 w-3 text-[var(--accent)]" />
                    )}
                    <span className="uppercase">{title.type}</span>
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {title.runtimeMin > 0
                      ? `${title.runtimeMin}m${
                          title.episodes ? ` (${title.episodes} eps)` : ""
                        }`
                      : "TBA"}
                  </span>
                  <span>·</span>
                  <span className="capitalize">{title.watchPriority}</span>
                </div>
              </div>
            </div>

            {/* Synopsis + Why Watch */}
            <div className="space-y-2 border-t border-[var(--border)] pt-3.5">
              <p className="text-[13px] leading-relaxed text-[var(--text)]/90">
                {title.tmdbOverview || title.spoilerFreeBlurb}
              </p>
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                <span className="font-medium text-[var(--text)]">
                  Timeline impact:
                </span>{" "}
                {title.whyWatch}
              </p>
            </div>

            {/* Cast Avatars Row */}
            {title.cast.length > 0 && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  Starring
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {title.cast.slice(0, 4).map((member) => (
                    <a
                      key={member.id}
                      href={`https://www.themoviedb.org/person/${member.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${member.name} on TMDB`}
                      className="group/cast text-center min-w-0 block cursor-pointer"
                    >
                      <div className="relative mx-auto h-11 w-11 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface)] group-hover/cast:border-[var(--accent)] transition-colors">
                        {member.profileUrl ? (
                          <Image
                            src={member.profileUrl}
                            alt={member.name}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="grid h-full w-full place-items-center font-mono text-[10px] text-[var(--muted)]">
                            {member.name.slice(0, 2)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[10px] font-medium text-[var(--text)] group-hover/cast:text-[var(--accent)] truncate transition-colors">
                        {member.name}
                      </p>
                      <p className="text-[9px] text-[var(--muted)] truncate">
                        {member.character}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Prerequisites & Credits */}
            {(prereqTitles.length > 0 ||
              title.hasMidCredits ||
              title.hasPostCredits) && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                {prereqTitles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--muted)] mr-1">
                      Watch before:
                    </span>
                    {prereqTitles.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectTitle(p)}
                        className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                )}

                {(title.hasMidCredits || title.hasPostCredits) && (
                  <div className="flex flex-wrap gap-1.5">
                    {title.hasMidCredits && (
                      <button
                        type="button"
                        onClick={() => toggleCreditsSeen(title.id, "mid")}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider transition-colors cursor-pointer ${
                          progress.midCreditsSeen
                            ? "border-emerald-500/50 bg-emerald-500/15 text-[var(--watched-text)]"
                            : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {progress.midCreditsSeen ? "✓ " : ""}Mid-Credits
                      </button>
                    )}
                    {title.hasPostCredits && (
                      <button
                        type="button"
                        onClick={() => toggleCreditsSeen(title.id, "post")}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider transition-colors cursor-pointer ${
                          progress.postCreditsSeen
                            ? "border-emerald-500/50 bg-emerald-500/15 text-[var(--watched-text)]"
                            : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {progress.postCreditsSeen ? "✓ " : ""}Post-Credits
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Custom Tactile 1–10 Rating Capsules */}
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="text-[var(--muted)]">Your Rating</span>
                <span className="text-[var(--text)] tabular-nums">
                  {progress.rating ? `${progress.rating} / 10` : "Tap to rate"}
                </span>
              </div>
              <div
                role="group"
                aria-label={`Rate ${title.title} from 1 to 10`}
                className="grid grid-cols-10 gap-1"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const active = (progress.rating ?? 0) >= num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        setRating(
                          title.id,
                          progress.rating === num ? null : num
                        )
                      }
                      aria-label={`Rate ${num} out of 10`}
                      className={`h-6 rounded-md font-mono text-[10px] transition-all cursor-pointer ${
                        active
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--border)] text-[var(--muted)] hover:bg-[var(--accent)]/15 hover:text-[var(--text)]"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => toggleWatched(title.id)}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 font-mono text-xs uppercase tracking-[0.15em] transition-all cursor-pointer ${
                  progress.watched
                    ? "bg-emerald-500/15 border border-emerald-500/50 text-[var(--watched-text)]"
                    : "bg-[var(--text)] text-[var(--bg)] hover:opacity-90"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{progress.watched ? "Watched" : "Mark Watched"}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWatchlist(title.id)}
                aria-label="Toggle watchlist"
                aria-pressed={progress.watchlist}
                title="Add to Watchlist"
                className={`rounded-full border p-2.5 transition-colors cursor-pointer ${
                  progress.watchlist
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Bookmark className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => incrementRewatch(title.id)}
                aria-label="Log rewatch"
                title={`Rewatches: ${progress.rewatchCount}`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-2.5 font-mono text-[10px] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{progress.rewatchCount}</span>
              </button>
            </div>
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
