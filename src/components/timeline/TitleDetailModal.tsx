"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Clock,
  Eye,
  EyeOff,
  Film,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { defaultTitleProgress, useWatchStore } from "@/store/useWatchStore";

interface TitleDetailModalProps {
  title: EnrichedMcuTitle | null;
  allTitles: EnrichedMcuTitle[];
  onSelectTitle: (title: EnrichedMcuTitle) => void;
  onClose: () => void;
}

const BURST_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

export function TitleDetailModal({
  title,
  allTitles,
  onSelectTitle,
  onClose,
}: TitleDetailModalProps) {
  const progressById = useWatchStore((s) => s.progressById);
  const toggleWatched = useWatchStore((s) => s.toggleWatched);
  const toggleWatchlist = useWatchStore((s) => s.toggleWatchlist);
  const setRating = useWatchStore((s) => s.setRating);
  const setReview = useWatchStore((s) => s.setReview);
  const toggleCreditsSeen = useWatchStore((s) => s.toggleCreditsSeen);

  const [burstKey, setBurstKey] = useState(0);
  const [revealSpoiler, setRevealSpoiler] = useState(false);

  useEffect(() => {
    if (!title) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [title, onClose]);

  const progress = title
    ? progressById[title.id] ?? defaultTitleProgress()
    : defaultTitleProgress();

  const prereqTitles = title
    ? title.prerequisites
        .map((pid) => allTitles.find((t) => t.id === pid))
        .filter((t): t is EnrichedMcuTitle => Boolean(t))
    : [];

  const handleMarkWatched = () => {
    if (!title) return;
    const willBeWatched = !progress.watched;
    toggleWatched(title.id);
    if (willBeWatched) {
      setBurstKey((k) => k + 1);
    }
  };

  return (
    <AnimatePresence>
      {title && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${title.title} full details`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            layoutId={`detail-panel-${title.id}`}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] shadow-2xl"
          >
            {/* Backdrop Hero Banner */}
            <div className="relative h-52 sm:h-72 w-full overflow-hidden bg-black">
              {title.backdropUrl ? (
                <Image
                  src={title.backdropUrl}
                  alt={`${title.title} backdrop`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 896px"
                  className="object-cover opacity-75"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background: `linear-gradient(135deg, ${title.posterMeta.bgFrom}, ${title.posterMeta.bgTo})`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface-elevated)] via-black/35 to-transparent" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close detail dialog"
                className="absolute top-4 right-4 z-10 rounded-full border border-white/20 bg-black/50 p-2 text-white hover:bg-black/75 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="relative -mt-20 px-5 sm:px-8 pb-8 space-y-6">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="w-32 sm:w-40 shrink-0 shadow-2xl">
                  <PosterArt title={title} watched={progress.watched} />
                </div>

                <div className="flex-1 pt-2 sm:pt-14 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--holo-text)]">
                    <span>Phase 0{title.phase}</span>
                    <span>·</span>
                    <span>{title.saga}</span>
                    <span>·</span>
                    <span>{title.releaseDate}</span>
                  </div>

                  <h2 className="font-display text-3xl sm:text-5xl uppercase leading-[0.92]">
                    {title.title}
                  </h2>

                  {title.tagline && (
                    <p className="text-xs sm:text-sm italic text-[var(--muted)]">
                      &ldquo;{title.tagline}&rdquo;
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                      {title.type === "movie" ? (
                        <Film className="h-3.5 w-3.5 text-[var(--accent)]" />
                      ) : (
                        <Tv className="h-3.5 w-3.5 text-[var(--accent)]" />
                      )}
                      {title.type}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {title.runtimeMin > 0
                        ? `${title.runtimeMin} min${
                            title.episodes ? ` (${title.episodes} eps)` : ""
                          }`
                        : "TBA"}
                    </span>
                    <span>Where: {title.platform}</span>
                    <span className="capitalize">
                      Priority: {title.watchPriority}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions Row with Particle Burst */}
              <div className="flex flex-wrap items-center gap-3 border-y border-[var(--border)] py-4">
                <div className="relative">
                  <button
                    type="button"
                    onClick={handleMarkWatched}
                    className={`relative inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-xs uppercase tracking-[0.16em] transition-all cursor-pointer ${
                      progress.watched
                        ? "bg-emerald-500/20 border border-emerald-500/50 text-[var(--watched-text)]"
                        : "bg-[var(--accent)] text-white hover:opacity-90"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {progress.watched ? "Watched" : "Mark as Watched"}
                    </span>
                  </button>

                  {burstKey > 0 && (
                    <span
                      key={burstKey}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      {BURST_ANGLES.map((deg) => {
                        const rad = (deg * Math.PI) / 180;
                        return (
                          <motion.span
                            key={deg}
                            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                            animate={{
                              x: Math.cos(rad) * 48,
                              y: Math.sin(rad) * 48,
                              scale: 0,
                              opacity: 0,
                            }}
                            transition={{ duration: 0.65, ease: "easeOut" }}
                            className="absolute h-2 w-2 rounded-full"
                            style={{ backgroundColor: "var(--accent)" }}
                          />
                        );
                      })}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleWatchlist(title.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 font-mono text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    progress.watchlist
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>
                    {progress.watchlist ? "In Watchlist" : "Add to Watchlist"}
                  </span>
                </button>

                {(title.hasMidCredits || title.hasPostCredits) && (
                  <div className="flex items-center gap-2 ml-auto">
                    {title.hasMidCredits && (
                      <button
                        type="button"
                        onClick={() => toggleCreditsSeen(title.id, "mid")}
                        className={`rounded-full border px-3 py-2 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                          progress.midCreditsSeen
                            ? "border-emerald-500/50 bg-emerald-500/15 text-[var(--watched-text)]"
                            : "border-[var(--border)] text-[var(--muted)]"
                        }`}
                      >
                        {progress.midCreditsSeen ? "✓ " : ""}Mid-Credits
                      </button>
                    )}
                    {title.hasPostCredits && (
                      <button
                        type="button"
                        onClick={() => toggleCreditsSeen(title.id, "post")}
                        className={`rounded-full border px-3 py-2 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                          progress.postCreditsSeen
                            ? "border-emerald-500/50 bg-emerald-500/15 text-[var(--watched-text)]"
                            : "border-[var(--border)] text-[var(--muted)]"
                        }`}
                      >
                        {progress.postCreditsSeen ? "✓ " : ""}Post-Credits
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Synopsis & Why Watch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    Spoiler-Free Synopsis
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--text)]/90">
                    {title.spoilerFreeBlurb || title.tmdbOverview || "TBA"}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--holo-text)]">
                      Why Watch This
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                      {title.whyWatch}
                    </p>
                  </div>

                  {prereqTitles.length > 0 && (
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                        Prerequisites
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {prereqTitles.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectTitle(p)}
                            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] uppercase tracking-wider hover:border-[var(--accent)] transition-colors cursor-pointer"
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Top Cast from TMDB */}
              {title.cast.length > 0 && (
                <div className="space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    Featured Cast
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {title.cast.map((member) => (
                      <div
                        key={member.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"
                      >
                        <div className="relative mx-auto h-14 w-14 overflow-hidden rounded-full bg-white/5">
                          {member.profileUrl ? (
                            <Image
                              src={member.profileUrl}
                              alt={member.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="grid h-full w-full place-items-center font-mono text-xs text-[var(--muted)]">
                              {member.name.slice(0, 2)}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs font-medium text-[var(--text)] truncate">
                          {member.name}
                        </p>
                        <p className="text-[10px] text-[var(--muted)] truncate">
                          {member.character}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Rating & Review */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[var(--border)] pt-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider">
                    <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Rating
                    </span>
                    <span>
                      {progress.rating ? `${progress.rating} / 10` : "Unrated"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={progress.rating ?? 7}
                    onChange={(e) => setRating(title.id, Number(e.target.value))}
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider">
                    <span className="text-[var(--muted)]">Short Review</span>
                    <button
                      type="button"
                      onClick={() =>
                        setReview(
                          title.id,
                          progress.review,
                          !progress.reviewHasSpoilers
                        )
                      }
                      className="inline-flex items-center gap-1 text-[10px] text-[var(--holo-text)] cursor-pointer"
                    >
                      {progress.reviewHasSpoilers ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                      <span>
                        {progress.reviewHasSpoilers
                          ? "Marked Spoiler"
                          : "Spoiler-Free"}
                      </span>
                    </button>
                  </div>

                  <div className="relative">
                    <textarea
                      rows={2}
                      value={progress.review}
                      onChange={(e) =>
                        setReview(
                          title.id,
                          e.target.value,
                          progress.reviewHasSpoilers
                        )
                      }
                      placeholder="Write your thoughts..."
                      className={`w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none ${
                        progress.reviewHasSpoilers && !revealSpoiler
                          ? "blur-sm focus:blur-none"
                          : ""
                      }`}
                    />
                    {progress.reviewHasSpoilers && !revealSpoiler && (
                      <button
                        type="button"
                        onClick={() => setRevealSpoiler(true)}
                        className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--holo-text)] underline cursor-pointer"
                      >
                        Reveal spoiler review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
