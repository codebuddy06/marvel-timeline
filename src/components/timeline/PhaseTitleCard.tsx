"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

const PHASE_NAMES: Record<
  number,
  { word: string; years: string; color: string; lightColor: string; secondary: string }
> = {
  1: { word: "PHASE ONE", years: "2008 – 2012", color: "#d93829", lightColor: "#c8232c", secondary: "#d97706" },
  2: { word: "PHASE TWO", years: "2013 – 2015", color: "#3b82c4", lightColor: "#0369a1", secondary: "#4f46e5" },
  3: { word: "PHASE THREE", years: "2016 – 2019", color: "#8b5cf6", lightColor: "#6d28d9", secondary: "#c026d3" },
  4: { word: "PHASE FOUR", years: "2021 – 2022", color: "#14b8a6", lightColor: "#0f766e", secondary: "#0284c7" },
  5: { word: "PHASE FIVE", years: "2023 – 2025", color: "#d97724", lightColor: "#c2410c", secondary: "#d97706" },
  6: { word: "PHASE SIX", years: "2025 – 2027", color: "#db2777", lightColor: "#be185d", secondary: "#4f46e5" },
};

export function PhaseTitleCard({
  phase,
  flagship,
}: {
  phase: number;
  flagship?: EnrichedMcuTitle;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const sideGlowRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useSmoothScroll();
  const theme = useWatchStore((s) => s.theme);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isLight = mounted && theme === "bright-glow";
  const meta = PHASE_NAMES[phase] ?? PHASE_NAMES[1];
  const activeColor = isLight ? meta.lightColor : meta.color;

  useEffect(() => {
    if (!cardRef.current || !contentRef.current || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 85%",
          end: "bottom 15%",
          scrub: true,
        },
      });

      tl.fromTo(
        contentRef.current,
        { opacity: 0, y: 28, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "none" },
        0
      )
        .to(
          contentRef.current,
          {
            opacity: 1,
            duration: 0.3,
            ease: "none",
          },
          0.35
        )
        .to(
          contentRef.current,
          {
            opacity: 0,
            y: -22,
            scale: 1.03,
            duration: 0.35,
            ease: "none",
          },
          0.65
        );

      if (sheenRef.current) {
        tl.fromTo(
          sheenRef.current,
          { xPercent: -140, opacity: 0 },
          { xPercent: 140, opacity: 1, duration: 0.55, ease: "none" },
          0.12
        ).to(
          sheenRef.current,
          { opacity: 0, duration: 0.25, ease: "none" },
          0.68
        );
      }

      if (sideGlowRef.current) {
        tl.fromTo(
          sideGlowRef.current,
          { xPercent: -35, opacity: 0 },
          { xPercent: 0, opacity: 0.9, duration: 0.4, ease: "none" },
          0.1
        ).to(
          sideGlowRef.current,
          { xPercent: 25, opacity: 0, duration: 0.4, ease: "none" },
          0.55
        );
      }
    }, cardRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <div
      ref={cardRef}
      className="relative w-full min-h-[76svh] flex flex-col items-center justify-center overflow-hidden px-6 py-20"
    >
      {/* Theme-aware atmospheric veil — smooth top/bottom fade with no harsh black box in Light mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? `linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.88) 22%, rgba(255,255,255,0.96) 50%, rgba(255,255,255,0.88) 78%, transparent 100%)`
            : `linear-gradient(to bottom, transparent 0%, rgba(4,4,7,0.92) 20%, rgba(4,4,7,0.97) 50%, rgba(4,4,7,0.92) 80%, transparent 100%)`,
        }}
      />

      {/* Subtle phase side-light glow illuminating the center */}
      <div
        ref={sideGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? `radial-gradient(ellipse 52% 40% at 44% 50%, ${activeColor}24 0%, ${meta.secondary}16 48%, transparent 76%)`
            : `radial-gradient(ellipse 46% 36% at 44% 50%, ${meta.color}22 0%, ${meta.color}0a 48%, transparent 76%)`,
        }}
      />

      {/* Faint glassy light beam sweeping left-to-right */}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-[-10%] left-1/2 -translate-x-1/2 w-[44vw] max-w-[520px] -skew-x-12 will-change-transform"
        style={{
          background: isLight
            ? `linear-gradient(90deg, transparent 0%, ${activeColor}1a 28%, rgba(255,255,255,0.75) 50%, ${meta.secondary}18 72%, transparent 100%)`
            : `linear-gradient(90deg, transparent 0%, ${meta.color}12 30%, rgba(255,255,255,0.065) 50%, ${meta.color}14 70%, transparent 100%)`,
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)",
        }}
      />

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center text-center space-y-5"
      >
        {/* Outlined Background Numeral */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-16 sm:-top-24 font-display text-[clamp(8rem,22vw,18rem)] leading-none select-none text-transparent ${
            isLight
              ? "[-webkit-text-stroke:1.5px_rgba(15,23,42,0.09)]"
              : "[-webkit-text-stroke:1.5px_rgba(255,255,255,0.12)]"
          }`}
        >
          0{phase}
        </span>

        <span
          className="relative z-10 font-mono text-[14px] font-medium tabular-nums"
          style={{ color: activeColor }}
        >
          {meta.years}
        </span>

        <h2
          className="relative z-10 font-display uppercase tracking-tight text-[clamp(3.2rem,9.5vw,8rem)] leading-[0.9] text-[var(--text)]"
          style={{
            textShadow: isLight
              ? `-12px 0 30px ${activeColor}26`
              : `-16px 0 38px ${meta.color}42, 0 0 22px rgba(255,255,255,0.06)`,
          }}
        >
          {meta.word}
        </h2>

        {flagship?.logoUrl ? (
          <div className="relative z-10 mt-3 h-14 sm:h-20 w-48 sm:w-72">
            <Image
              src={flagship.logoUrl}
              alt={`${flagship.title} logo`}
              fill
              loading="lazy"
              sizes="288px"
              className={`object-contain ${
                isLight ? "drop-shadow-[0_2px_10px_rgba(15,23,42,0.34)]" : ""
              }`}
            />
          </div>
        ) : flagship ? (
          <p className="relative z-10 mt-2 font-serif-italic text-2xl sm:text-3xl text-[var(--muted)]">
            {flagship.title}
          </p>
        ) : null}
      </div>
    </div>
  );
}
