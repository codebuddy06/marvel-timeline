"use client";

import { ArrowUp, EyeOff, Volume2, VolumeX } from "lucide-react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

export function Footer() {
  const { scrollTo } = useSmoothScroll();
  const focusMode = useWatchStore((s) => s.focusMode);
  const setFocusMode = useWatchStore((s) => s.setFocusMode);
  const soundEnabled = useWatchStore((s) => s.soundEnabled);
  const toggleSound = useWatchStore((s) => s.toggleSound);

  return (
    <footer className="relative border-t border-[var(--border)] bg-[var(--surface)] px-5 sm:px-10 py-12">
      <div className="mx-auto max-w-6xl flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-2xl uppercase tracking-wider text-[var(--text)]">
              Multiverse Timeline
            </p>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              Fan-made, non-commercial MCU watch tracker. Not affiliated with or
              endorsed by Marvel Studios or The Walt Disney Company.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFocusMode(!focusMode)}
              aria-pressed={focusMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                focusMode
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--accent)]"
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>{focusMode ? "Focus Mode: On" : "Focus Mode"}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[var(--muted)]" />
              )}
              <span>{soundEnabled ? "Sound: On" : "Sound: Off"}</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo("#hero", 0)}
              className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5 text-[var(--accent)]" />
            </button>
          </div>
        </div>

        <div className="border-t border-[var(--border)] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] font-mono text-[var(--muted)]">
          <p>
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </p>
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--text)] underline underline-offset-4"
          >
            themoviedb.org
          </a>
        </div>
      </div>
    </footer>
  );
}
