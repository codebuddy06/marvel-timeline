"use client";

import { ArrowUp, EyeOff, Mail, Volume2, VolumeX } from "lucide-react";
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

        <div className="border-t border-[var(--border)] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[var(--text)] font-medium">
              Built by Tanishq Agarwal
            </span>
            <a
              href="https://github.com/codebuddy06/marvel-timeline"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-[var(--text)] hover:border-[var(--accent)] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[var(--accent)]"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a
              href="mailto:codebuddy06@gmail.com"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-[var(--text)] hover:border-[var(--accent)] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Contact</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <p>
              Uses the TMDB API (not endorsed or certified by TMDB).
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
      </div>
    </footer>
  );
}
