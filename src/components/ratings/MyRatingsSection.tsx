"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Eye, EyeOff, Star } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { useWatchStore } from "@/store/useWatchStore";

const emptySubscribe = () => () => {};

/**
 * v2 Community Aggregate schema contract ready for Supabase RPC/view hydration.
 */
export interface CommunityRatingAggregate {
  titleId: string;
  averageRating: number;
  ratingCount: number;
}

export function MyRatingsSection({
  catalog,
  onSelectTitle,
}: {
  catalog: EnrichedMcuTitle[];
  onSelectTitle: (title: EnrichedMcuTitle) => void;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const progressById = useWatchStore((s) => s.progressById);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const ratedItems = useMemo(() => {
    if (!mounted) return [];
    return catalog
      .map((item) => ({
        item,
        progress: progressById[item.id],
      }))
      .filter(
        (entry) =>
          entry.progress &&
          (entry.progress.rating !== null || entry.progress.review.trim() !== "")
      );
  }, [catalog, mounted, progressById]);

  const distribution = useMemo(() => {
    const counts = Array.from({ length: 10 }, () => 0);
    for (const entry of ratedItems) {
      const r = entry.progress?.rating;
      if (r && r >= 1 && r <= 10) counts[r - 1]++;
    }
    const max = Math.max(1, ...counts);
    return counts.map((count, idx) => ({
      score: idx + 1,
      count,
      heightPct: Math.round((count / max) * 100),
    }));
  }, [ratedItems]);

  const average = useMemo(() => {
    const scores = ratedItems
      .map((e) => e.progress?.rating)
      .filter((r): r is number => typeof r === "number");
    if (scores.length === 0) return null;
    return (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
  }, [ratedItems]);

  return (
    <section
      id="my-ratings"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 py-16 border-t border-[var(--border)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Personal Archive
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-5xl uppercase text-[var(--text)]">
            My Ratings &amp; Reviews
          </h2>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs text-[var(--muted)]">
          <span>{ratedItems.length} entries</span>
          {average && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[var(--text)]">
              <Star className="h-3.5 w-3.5 text-[var(--accent-secondary)] fill-current" />
              Avg {average} / 10
            </span>
          )}
        </div>
      </div>

      {/* 1-10 Rating Distribution */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 mb-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)] mb-4">
          Rating Distribution (1 — 10)
        </p>
        <div className="grid grid-cols-10 gap-2 h-24 items-end">
          {distribution.map((bar) => (
            <div key={bar.score} className="flex flex-col items-center gap-1.5 h-full justify-end">
              <div
                className="w-full rounded-t bg-[var(--accent)]/80 transition-all duration-500 min-h-[4px]"
                style={{
                  height: bar.count > 0 ? `${Math.max(14, bar.heightPct)}%` : "4px",
                  opacity: bar.count > 0 ? 1 : 0.2,
                }}
                title={`${bar.score}/10: ${bar.count}`}
              />
              <span className="font-mono text-[10px] text-[var(--muted)]">
                {bar.score}
              </span>
            </div>
          ))}
        </div>
      </div>

      {ratedItems.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          Select any film or series on the timeline to rate it from 1–10 or save
          a spoiler-protected review.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ratedItems.map(({ item, progress }) => {
            const blurred =
              Boolean(progress?.reviewHasSpoilers) && !revealedIds[item.id];
            return (
              <article
                key={item.id}
                onClick={() => onSelectTitle(item)}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)] transition-colors cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl uppercase text-[var(--text)]">
                    {item.title}
                  </h3>
                  {progress?.rating && (
                    <span className="font-mono text-xs text-[var(--accent-secondary)]">
                      {progress.rating} / 10
                    </span>
                  )}
                </div>

                {progress?.review && (
                  <div className="space-y-1.5">
                    <p
                      className={`text-xs sm:text-sm text-[var(--muted)] transition-all ${
                        blurred ? "blur-sm select-none" : ""
                      }`}
                    >
                      {progress.review}
                    </p>
                    {progress.reviewHasSpoilers && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRevealedIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }));
                        }}
                        className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--holo-text)] cursor-pointer"
                      >
                        {blurred ? (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Reveal spoiler</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>Hide spoiler</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
