"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { ResolvedHeroLine } from "../../../data/heroLines";
import type { HeroRotationElements } from "@/hooks/useHeroRotation";

interface RotatingHeroHeadlineProps {
  line: ResolvedHeroLine;
  eligibleLines: ResolvedHeroLine[];
  isManuallyPaused: boolean;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onHoverChange: (hovered: boolean) => void;
  prefersReducedMotion: boolean;
  registerElements: (els: Partial<HeroRotationElements>) => void;
}

export function RotatingHeroHeadline({
  line,
  eligibleLines,
  isManuallyPaused,
  onTogglePause,
  onPrev,
  onNext,
  onHoverChange,
  prefersReducedMotion,
  registerElements,
}: RotatingHeroHeadlineProps) {
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerElements({
      line1: line1Ref.current,
      line2: line2Ref.current,
      line3: line3Ref.current,
      progressBar: progressRef.current,
    });
  }, [registerElements]);

  return (
    <div
      className="relative"
      onPointerEnter={() => onHoverChange(true)}
      onPointerLeave={() => onHoverChange(false)}
    >
      {/* Static, visually hidden H1 for SEO and screen readers */}
      <h1 className="sr-only">Every Marvel story in one cut.</h1>

      {/* Fixed-height grid sizer prevents any layout shift across all lines & breakpoints */}
      <div
        aria-hidden="true"
        className="grid grid-cols-1 grid-rows-1 items-center"
      >
        {/* Invisible sizers for every eligible line */}
        {eligibleLines.map((candidate) => (
          <div
            key={candidate.id}
            className="invisible pointer-events-none select-none col-start-1 row-start-1 font-display uppercase tracking-tight text-[clamp(2.1rem,8.2vw,3.25rem)] sm:text-[clamp(3.25rem,min(8.5vw,14.5vh),9rem)] leading-[0.9]"
          >
            <span className="block">{candidate.lines[0]}</span>
            <span className="font-serif-italic normal-case block text-[clamp(2.25rem,8.6vw,3.4rem)] sm:text-[clamp(3.35rem,min(8.8vw,15vh),9.3rem)] leading-[1.14] py-0.5">
              {candidate.lines[1]}
            </span>
            <span className="block">{candidate.lines[2]}</span>
          </div>
        ))}

        {/* Active animated headline */}
        <div className="col-start-1 row-start-1 font-display uppercase tracking-tight text-[clamp(2.1rem,8.2vw,3.25rem)] sm:text-[clamp(3.25rem,min(8.5vw,14.5vh),9rem)] text-white leading-[0.9]">
          <div className="overflow-hidden">
            <span
              ref={line1Ref}
              className="title-line block will-change-transform"
            >
              {line.lines[0]}
            </span>
          </div>
          <div className="overflow-hidden">
            <span
              ref={line2Ref}
              className="title-italic font-serif-italic normal-case block text-[clamp(2.25rem,8.6vw,3.4rem)] sm:text-[clamp(3.35rem,min(8.8vw,15vh),9.3rem)] leading-[1.14] py-0.5 text-[var(--accent)] will-change-transform"
            >
              {line.lines[1]}
            </span>
          </div>
          <div className="overflow-hidden">
            <span
              ref={line3Ref}
              className="title-line block will-change-transform"
            >
              {line.lines[2]}
            </span>
          </div>
        </div>
      </div>

      {/* Progress bar + Prev / Pause / Next controls */}
      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="relative h-[2px] flex-1 max-w-[200px] overflow-hidden bg-white/10">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-[var(--accent)] opacity-60"
            style={{ transform: prefersReducedMotion ? "scaleX(0)" : undefined }}
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous headline"
            onClick={onPrev}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-pressed={isManuallyPaused}
            aria-label={
              isManuallyPaused
                ? "Play rotating headlines"
                : "Pause rotating headlines"
            }
            onClick={onTogglePause}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            {isManuallyPaused ? (
              <Play className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            aria-label="Next headline"
            onClick={onNext}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
