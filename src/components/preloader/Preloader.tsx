"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const MORPH_WORDS = ["Assemble", "Timeline", "Universe"] as const;

interface PreloaderProps {
  onComplete: () => void;
}

function RollingDigit({ value }: { value: number }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-top leading-none">
      <span
        className="flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
        style={{ transform: `translate3d(0, -${value * 10}%, 0)` }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <span key={d} className="block h-[1em] text-center">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [percent, setPercent] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduced) {
      const raf = window.requestAnimationFrame(() => {
        if (completedRef.current) return;
        completedRef.current = true;
        setDismissed(true);
        onComplete();
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const progressObj = { value: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        if (completedRef.current) return;
        completedRef.current = true;
        if (overlayRef.current) {
          gsap.to(overlayRef.current, {
            clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)",
            duration: 0.9,
            ease: "expo.inOut",
            onComplete: () => {
              setDismissed(true);
              onComplete();
            },
          });
        } else {
          setDismissed(true);
          onComplete();
        }
      },
    });

    tl.to(progressObj, {
      value: 100,
      duration: 1.9,
      ease: "power3.inOut",
      onUpdate: () => {
        const current = Math.round(progressObj.value);
        setPercent(current);
        if (current < 34) {
          setWordIndex(0);
        } else if (current < 72) {
          setWordIndex(1);
        } else {
          setWordIndex(2);
        }
      },
    });

    return () => {
      tl.kill();
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setDismissed(true);
    onComplete();
  };

  if (dismissed) return null;

  const padded = String(percent).padStart(3, "0");
  const hundreds = Number(padded[0]);
  const tens = Number(padded[1]);
  const ones = Number(padded[2]);

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-live="polite"
      aria-label={`Loading Multiverse Timeline ${percent}%`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#05060b] text-[#f5f7ff] px-6 py-8 sm:px-12 sm:py-10 select-none"
      style={{
        clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(239,68,68,0.22), rgba(168,85,247,0.12) 40%, transparent 72%)",
        }}
      />

      <div className="relative z-10 flex items-center justify-between text-xs font-mono uppercase tracking-[0.22em] text-white/60">
        <span>Multiverse Timeline // v1.0</span>
        <button
          type="button"
          onClick={handleSkip}
          className="rounded-full border border-white/15 px-3 py-1 text-[11px] hover:border-white/40 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          Skip intro
        </button>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center gap-6 text-center">
        <div className="relative h-12 sm:h-16 w-full max-w-md overflow-hidden">
          {MORPH_WORDS.map((word, idx) => {
            const active = idx === wordIndex;
            const past = idx < wordIndex;
            return (
              <span
                key={word}
                className="absolute inset-0 flex items-center justify-center font-display text-3xl sm:text-5xl uppercase tracking-[0.14em] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  opacity: active ? 1 : 0,
                  transform: active
                    ? "translate3d(0, 0, 0) scale(1)"
                    : past
                      ? "translate3d(0, -40%, 0) scale(0.92)"
                      : "translate3d(0, 40%, 0) scale(1.06)",
                  filter: active ? "blur(0px)" : "blur(8px)",
                }}
              >
                {word}
              </span>
            );
          })}
        </div>

        <div className="h-[2px] w-52 sm:w-72 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-purple-500 transition-[width] duration-75"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="relative z-10 flex items-end justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-white/50">
          Synchronizing Sacred Timeline
        </span>

        <div className="font-display text-6xl sm:text-8xl leading-none tracking-tight text-white tabular-nums flex items-baseline">
          <RollingDigit value={hundreds} />
          <RollingDigit value={tens} />
          <RollingDigit value={ones} />
          <span className="ml-1 text-2xl sm:text-4xl text-red-400">%</span>
        </div>
      </div>
    </div>
  );
}
