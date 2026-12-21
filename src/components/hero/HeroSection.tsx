"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, Play } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import type { HeroLineContext } from "../../../data/heroLines";
import { HeroDustCanvas } from "@/components/hero/HeroDustCanvas";
import { RotatingHeroHeadline } from "@/components/hero/RotatingHeroHeadline";
import { PosterArt } from "@/components/posters/PosterArt";
import { useHeroRotation } from "@/hooks/useHeroRotation";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

const PHASE_TINT_COLORS: Record<number, { dark: string; light: string; secondary: string }> = {
  1: { dark: "#d93829", light: "#c8232c", secondary: "#d97706" },
  2: { dark: "#3b82c4", light: "#0369a1", secondary: "#4f46e5" },
  3: { dark: "#8b5cf6", light: "#6d28d9", secondary: "#c026d3" },
  4: { dark: "#14b8a6", light: "#0f766e", secondary: "#0284c7" },
  5: { dark: "#d97724", light: "#c2410c", secondary: "#d97706" },
  6: { dark: "#db2777", light: "#be185d", secondary: "#4f46e5" },
};

function formatTimecode(minutes: number): string {
  const totalFrames = Math.max(0, Math.round(minutes * 60 * 24));
  const ff = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const ss = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const mm = totalMin % 60;
  const hh = Math.floor(totalMin / 60);
  return [hh, mm, ss, ff].map((n) => String(n).padStart(2, "0")).join(":");
}

interface HeroSectionProps {
  ready: boolean;
  catalog: EnrichedMcuTitle[];
  onSelectTitle?: (title: EnrichedMcuTitle) => void;
}

export function HeroSection({ ready, catalog, onSelectTitle }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const backdropWrapRef = useRef<HTMLDivElement>(null);
  const headlineWrapRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const posterWrapRef = useRef<HTMLDivElement>(null);
  const posterStreakRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);

  const [posterTilt, setPosterTilt] = useState({ rx: 0, ry: 0 });
  const [failedPosterId, setFailedPosterId] = useState<string | null>(null);

  const hasMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const theme = useWatchStore((s) => s.theme);
  const progressById = useWatchStore((s) => s.progressById);
  const orderMode = useWatchStore((s) => s.orderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const { scrollTo, prefersReducedMotion } = useSmoothScroll();
  const isLight = hasMounted && theme === "bright-glow";

  const mcuTitles = useMemo(
    () => catalog.filter((t) => !t.isLegacy && !t.isXMen),
    [catalog]
  );

  const orderedMcuTitles = useMemo(() => {
    if (orderMode === "chronological") {
      return [...mcuTitles].sort(
        (a, b) => a.chronologicalIndex - b.chronologicalIndex
      );
    }
    if (orderMode === "essential") {
      return mcuTitles.filter((t) => t.watchPriority === "essential");
    }
    if (orderMode === "character" && characterFilter !== "all") {
      return mcuTitles.filter((t) => t.characters.includes(characterFilter));
    }
    return mcuTitles;
  }, [mcuTitles, orderMode, characterFilter]);

  const totalRuntimeMin = useMemo(
    () => catalog.reduce((sum, t) => sum + (t.runtimeMin || 0), 0),
    [catalog]
  );

  const watchedCount = useMemo(() => {
    if (!hasMounted) return 0;
    return mcuTitles.filter((t) => progressById[t.id]?.watched).length;
  }, [hasMounted, mcuTitles, progressById]);

  const nextUnwatched = useMemo(() => {
    if (!hasMounted) return orderedMcuTitles[0] ?? mcuTitles[0] ?? catalog[0];
    return (
      orderedMcuTitles.find((item) => !progressById[item.id]?.watched) ??
      orderedMcuTitles[0] ??
      mcuTitles[0] ??
      catalog[0]
    );
  }, [hasMounted, orderedMcuTitles, mcuTitles, catalog, progressById]);

  const doomsdayTitle = useMemo(
    () => catalog.find((t) => t.id === "avengers-doomsday") ?? null,
    [catalog]
  );

  const nextUnreleasedTitle = useMemo(() => {
    const now = new Date();
    const todayLocal = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const upcoming = catalog
      .filter((t) => t.releaseDate && t.releaseDate !== "TBA")
      .map((t) => {
        const target = new Date(`${t.releaseDate}T00:00:00`);
        const days = Math.ceil(
          (target.getTime() - todayLocal.getTime()) / 86_400_000
        );
        return { item: t, days };
      })
      .filter((x) => !Number.isNaN(x.days) && x.days > 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0]?.item ?? null;
  }, [catalog]);

  const getFreshHeroContext = useCallback((): HeroLineContext => {
    const now = new Date();
    const todayLocal = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const doomsdayDateStr =
      doomsdayTitle && doomsdayTitle.releaseDate !== "TBA"
        ? doomsdayTitle.releaseDate
        : "2026-12-18";
    const doomsdayTarget = new Date(`${doomsdayDateStr}T00:00:00`);
    const N = Number.isNaN(doomsdayTarget.getTime())
      ? null
      : Math.ceil(
          (doomsdayTarget.getTime() - todayLocal.getTime()) / 86_400_000
        );

    const isPostDoomsday = N !== null && N <= 0;

    const unwatchedMin = mcuTitles.reduce((sum, t) => {
      if (hasMounted && progressById[t.id]?.watched) return sum;
      return sum + (t.runtimeMin || 0);
    }, 0);
    const H = Math.round(unwatchedMin / 60);

    const upcoming = catalog
      .filter((t) => t.releaseDate && t.releaseDate !== "TBA")
      .map((t) => {
        const target = new Date(`${t.releaseDate}T00:00:00`);
        const days = Math.ceil(
          (target.getTime() - todayLocal.getTime()) / 86_400_000
        );
        return { title: t.title, days };
      })
      .filter((t) => !Number.isNaN(t.days) && t.days > 0)
      .sort((a, b) => a.days - b.days);

    const nextUpcoming = upcoming[0] ?? null;

    return {
      N,
      H,
      nextTitle: nextUpcoming ? nextUpcoming.title : null,
      nextN: nextUpcoming ? nextUpcoming.days : null,
      isPostDoomsday,
    };
  }, [catalog, mcuTitles, hasMounted, progressById, doomsdayTitle]);

  const heroLineContext = useMemo(
    () => getFreshHeroContext(),
    [getFreshHeroContext]
  );
  const doomsdayDays = heroLineContext.N ?? 0;

  const rotation = useHeroRotation({
    ready,
    heroRef: sectionRef,
    catalog,
    nextUnwatched,
    doomsdayTitle,
    nextUnreleasedTitle,
    getFreshContext: getFreshHeroContext,
    context: heroLineContext,
    prefersReducedMotion,
  });

  const {
    line,
    movie,
    badgeText,
    eligibleLines,
    isManuallyPaused,
    togglePause,
    setHovered,
    setFocused,
    next,
    prev,
    registerElements,
  } = rotation;

  useEffect(() => {
    registerElements({
      heroFlare: flareRef.current,
      posterWrap: posterWrapRef.current,
      posterStreak: posterStreakRef.current,
    });
  }, [registerElements]);

  // Two stacked backdrop layers for smooth 900ms crossfade + Ken Burns restart
  const [backdropState, setBackdropState] = useState<{
    activeSlot: 0 | 1;
    slots: [
      { id: string; url: string | null; gen: number },
      { id: string; url: string | null; gen: number },
    ];
  }>(() => ({
    activeSlot: 0,
    slots: [
      { id: movie.id, url: movie.backdropUrl, gen: 0 },
      { id: movie.id, url: movie.backdropUrl, gen: 0 },
    ],
  }));

  const lastBackdropMovieIdRef = useRef<string>(movie.id);
  useEffect(() => {
    if (movie.id === lastBackdropMovieIdRef.current) return;
    lastBackdropMovieIdRef.current = movie.id;
    setBackdropState((prevState) => {
      const nextSlot: 0 | 1 = prevState.activeSlot === 0 ? 1 : 0;
      const nextSlots: [
        { id: string; url: string | null; gen: number },
        { id: string; url: string | null; gen: number },
      ] = [...prevState.slots] as [
        { id: string; url: string | null; gen: number },
        { id: string; url: string | null; gen: number },
      ];
      nextSlots[nextSlot] = {
        id: movie.id,
        url: movie.backdropUrl,
        gen: prevState.slots[nextSlot].gen + 1,
      };
      return { activeSlot: nextSlot, slots: nextSlots };
    });
  }, [movie.id, movie.backdropUrl]);

  // Scroll camera push + timecode
  useEffect(() => {
    if (!ready || !sectionRef.current) return;

    const alreadyPlayed =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("multiverse-hero-played") === "1";

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion && !alreadyPlayed && headlineWrapRef.current) {
        window.sessionStorage.setItem("multiverse-hero-played", "1");
        const lines = headlineWrapRef.current.querySelectorAll(".title-line");
        const italicWord = headlineWrapRef.current.querySelector(".title-italic");

        gsap.fromTo(
          lines,
          { letterSpacing: "0.3em", filter: "blur(8px)", opacity: 0, y: 12 },
          {
            letterSpacing: "0em",
            filter: "blur(0px)",
            opacity: 1,
            y: 0,
            duration: 1.2,
            stagger: 0.14,
            ease: "expo.out",
          }
        );

        if (italicWord) {
          gsap.fromTo(
            italicWord,
            { opacity: 0, filter: "blur(8px)" },
            {
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.9,
              delay: 0.45,
              ease: "expo.out",
            }
          );
        }

        if (flareRef.current) {
          gsap.fromTo(
            flareRef.current,
            { xPercent: -110, opacity: 0 },
            {
              xPercent: 110,
              keyframes: [
                { opacity: 0.25, duration: 0.4 },
                { opacity: 0, duration: 0.4 },
              ],
              duration: 0.8,
              delay: 0.25,
              ease: "power2.inOut",
            }
          );
        }
      }

      if (!prefersReducedMotion && backdropWrapRef.current) {
        gsap.to(backdropWrapRef.current, {
          scale: 1.12,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      if (!prefersReducedMotion && headlineWrapRef.current) {
        gsap.to(headlineWrapRef.current, {
          y: -48,
          opacity: 0.25,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      if (!prefersReducedMotion && bottomBarRef.current) {
        gsap.to(bottomBarRef.current, {
          yPercent: 100,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "65% top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      ScrollTrigger.create({
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          if (timecodeRef.current) {
            timecodeRef.current.textContent = formatTimecode(
              self.progress * totalRuntimeMin
            );
          }
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [ready, prefersReducedMotion, totalRuntimeMin]);

  const handlePosterMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setPosterTilt({
      rx: (0.5 - py) * 12,
      ry: (px - 0.5) * 12,
    });
  };

  const handlePosterClick = () => {
    const targetEl = document.querySelector(`#timeline-card-${movie.id}`);
    if (targetEl) {
      scrollTo(`#timeline-card-${movie.id}`, -96);
    } else {
      scrollTo("#sacred-timeline", -72);
    }
    onSelectTitle?.(movie);
  };

  const phaseCombo = PHASE_TINT_COLORS[movie.phase] ?? PHASE_TINT_COLORS[1];
  const phaseTint = isLight ? phaseCombo.light : phaseCombo.dark;
  const backdropTransitionMs = prefersReducedMotion ? 300 : 900;

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden pt-16 sm:pt-20 pb-[calc(max(3.5vh,36px)+24px)] sm:pb-[calc(max(6vh,40px)+24px)] px-5 sm:px-10"
    >
      {/* Dual Stacked Backdrop Layers (GPU contrast/saturation without heavy SVG filter pass) */}
      <div
        ref={backdropWrapRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden will-change-transform ${
          isLight ? "saturate-[1.16] contrast-[1.03]" : "saturate-[1.12] contrast-[1.08]"
        }`}
      >
        {backdropState.slots.map((slot, idx) => {
          const isActive = backdropState.activeSlot === idx;
          if (!slot.url) return null;
          return (
            <div
              key={`${idx}-${slot.id}-${slot.gen}`}
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{
                opacity: isActive ? (isLight ? 0.34 : 0.58) : 0,
                transitionDuration: `${backdropTransitionMs}ms`,
              }}
            >
              <Image
                src={slot.url}
                alt=""
                fill
                priority={idx === 0 && slot.gen === 0}
                sizes="100vw"
                className={`object-cover ${
                  !prefersReducedMotion && isActive ? "animate-ken-burns" : ""
                }`}
              />
            </div>
          );
        })}

        {/* Phase Chromatic Wash + Theme-Matched Readability Veil */}
        <div
          className="absolute inset-0"
          style={{
            background: isLight
              ? `radial-gradient(ellipse 68% 62% at 72% 46%, ${phaseTint}24 0%, ${phaseCombo.secondary}14 45%, transparent 74%), linear-gradient(95deg, rgba(246,247,251,0.96) 14%, rgba(246,247,251,0.72) 56%, rgba(246,247,251,0.88) 100%), linear-gradient(180deg, rgba(246,247,251,0.78) 0%, transparent 26%, transparent 70%, rgba(246,247,251,0.97) 100%)`
              : `radial-gradient(ellipse 80% 70% at 62% 45%, ${phaseTint}16, transparent 72%), linear-gradient(95deg, rgba(7,7,10,0.92) 12%, rgba(7,7,10,0.58) 58%, rgba(7,7,10,0.82) 100%), linear-gradient(180deg, rgba(7,7,10,0.75) 0%, transparent 25%, transparent 70%, rgba(7,7,10,0.94) 100%)`,
          }}
        />
      </div>

      {/* Depth-of-field dust particles */}
      <HeroDustCanvas />

      {/* Horizontal Anamorphic Light-Flare Streak */}
      <div
        ref={flareRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[34%] left-0 right-0 h-[1px] z-10 opacity-0"
        style={{
          background: isLight
            ? `linear-gradient(90deg, transparent 0%, ${phaseTint}66 35%, ${phaseCombo.secondary}aa 50%, ${phaseTint}66 65%, transparent 100%)`
            : "linear-gradient(90deg, transparent 0%, rgba(125,211,252,0.7) 35%, rgba(240,249,255,1) 50%, rgba(125,211,252,0.7) 65%, transparent 100%)",
          boxShadow: isLight
            ? `0 0 18px 2px ${phaseTint}35`
            : "0 0 18px 2px rgba(125,211,252,0.35)",
        }}
      />

      {/* Main 3-Column Grid: headline (1fr) | poster (auto) | 72px rail gutter */}
      <div className="relative z-20 mx-auto w-full max-w-[1400px] flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_72px] items-center gap-6 lg:gap-10 py-3 sm:py-4">
        {/* Column 1: Headline + Sub-copy + Chip + CTAs */}
        <div ref={headlineWrapRef} className="space-y-3 sm:space-y-3.5">
          <RotatingHeroHeadline
            line={line}
            eligibleLines={eligibleLines}
            isManuallyPaused={isManuallyPaused}
            onTogglePause={togglePause}
            onPrev={prev}
            onNext={next}
            prefersReducedMotion={prefersReducedMotion}
            registerElements={registerElements}
          />

          <p className="text-base sm:text-lg font-medium text-[var(--text)]">
            Every Marvel story in one cut.
          </p>

          <p className="max-w-xl text-sm sm:text-base leading-snug sm:leading-relaxed text-[var(--muted)]">
            Every film, series and special in the right order. Mark what
            you&apos;ve watched and we&apos;ll plan the rest.
          </p>

          {/* Live Data Chip */}
          <div
            className={`inline-flex items-center rounded-md border px-3 py-1.5 font-mono text-[13px] sm:text-[14px] tabular-nums ${
              isLight
                ? "border-slate-900/12 bg-white/85 text-slate-900 shadow-sm"
                : "border-white/10 bg-white/10 text-white"
            }`}
          >
            {doomsdayDays > 0
              ? `Doomsday in ${doomsdayDays} days · you've watched ${watchedCount} of ${mcuTitles.length}`
              : heroLineContext.nextTitle && heroLineContext.nextN
                ? `Doomsday is in theatres · ${heroLineContext.nextTitle} in ${heroLineContext.nextN}d · ${watchedCount}/${mcuTitles.length} watched`
                : `Doomsday is out · ${watchedCount} of ${mcuTitles.length} watched`}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {nextUnwatched && (
              <button
                type="button"
                onClick={() => scrollTo("#sacred-timeline", -72)}
                className={`inline-flex items-center gap-2.5 rounded-lg px-5 py-3 text-[14px] sm:text-[15px] font-medium transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${
                  isLight
                    ? "bg-slate-900 text-white shadow-[0_10px_24px_-8px_rgba(15,23,42,0.4)] hover:bg-slate-800"
                    : "bg-white text-[#07070a]"
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Continue: {nextUnwatched.title}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollTo("#road-to-doomsday", -72)}
              className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-[14px] sm:text-[15px] font-medium transition-colors cursor-pointer ${
                isLight
                  ? "border-slate-900/15 bg-white/90 text-slate-900 hover:border-[var(--accent)] hover:bg-white shadow-sm"
                  : "border-transparent bg-white/12 text-white hover:bg-white/20"
              }`}
            >
              {doomsdayDays > 0 ? "Road to Doomsday" : "Road to Secret Wars"}
            </button>
          </div>
        </div>

        {/* Column 2: Synced Poster Card + 14px One-Line Caption (bottom-padded for stats pill clearance) */}
        <div className="flex flex-col items-start lg:items-end lg:pb-[88px]">
          <div ref={posterWrapRef} className="will-change-transform">
            <button
              type="button"
              onClick={handlePosterClick}
              onPointerMove={handlePosterMove}
              onPointerEnter={() => setHovered(true)}
              onPointerLeave={() => {
                setPosterTilt({ rx: 0, ry: 0 });
                setHovered(false);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              aria-label={`Open ${movie.title} details`}
              className="group relative block w-[min(58vw,260px)] lg:w-[clamp(280px,23.5vw,460px)] text-left transition-transform duration-200 ease-out will-change-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-[8px]"
              style={{
                transform: `perspective(900px) rotateX(${posterTilt.rx}deg) rotateY(${posterTilt.ry}deg)`,
              }}
            >
              <div
                className={`relative aspect-[2/3] w-full overflow-hidden rounded-[8px] ${
                  isLight
                    ? "bg-white ring-1 ring-slate-900/10 shadow-[0_24px_45px_-16px_rgba(15,23,42,0.28)]"
                    : "bg-[#111218] shadow-[0_30px_50px_-15px_rgba(0,0,0,0.85)]"
                }`}
              >
                {movie.posterUrl && failedPosterId !== movie.id ? (
                  <Image
                    src={movie.posterUrl}
                    alt={`${movie.title} (${movie.year}) poster`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 260px, 460px"
                    className="object-cover"
                    onError={() => setFailedPosterId(movie.id)}
                  />
                ) : (
                  <PosterArt title={movie} watched compact />
                )}

                {/* Corner badge for @nextUnwatched or pre-release @doomsday */}
                {badgeText && (
                  <span className="absolute top-3 left-3 z-10 rounded-md bg-slate-950/82 px-2.5 py-1 font-mono text-[12px] font-medium text-white border border-white/15">
                    {badgeText}
                  </span>
                )}

                {/* Subtle light streak passing across poster on swap */}
                <div
                  ref={posterStreakRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-0 right-0 h-[1px] opacity-0"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(186,230,253,0.75) 50%, transparent 100%)",
                    boxShadow: "0 0 14px 2px rgba(125,211,252,0.35)",
                  }}
                />
              </div>

              {/* Soft Floor Shadow */}
              <div
                aria-hidden="true"
                className={`mx-auto mt-3 h-3 w-4/5 rounded-full blur-md ${
                  isLight ? "bg-slate-900/20" : "bg-black/70"
                }`}
              />
            </button>
          </div>

          <p className="mt-1.5 max-w-[min(58vw,260px)] lg:max-w-[clamp(280px,23.5vw,460px)] truncate font-mono text-[14px] text-[var(--muted)] tabular-nums">
            {movie.title} · {movie.year} · Phase {movie.phase}
          </p>
        </div>

        {/* Column 3: 72px Gutter reserved for fixed PhaseProgressRail */}
        <div aria-hidden="true" className="hidden lg:block w-[72px]" />
      </div>

      {/* Bottom Cinema Bar (retracting on scroll) */}
      <div
        ref={bottomBarRef}
        className={`fixed bottom-0 inset-x-0 z-30 h-[36px] sm:h-[6vh] min-h-[36px] sm:min-h-[40px] flex items-center border-t px-4 sm:px-8 ${
          isLight
            ? "bg-white/92 border-slate-900/10 text-slate-800 shadow-[0_-1px_12px_rgba(15,23,42,0.05)]"
            : "bg-black/85 border-white/10 text-white/85"
        }`}
      >
        <div
          className={`mx-auto w-full max-w-[1400px] flex items-center justify-between text-[13px] sm:text-[14px] ${
            isLight ? "text-slate-800" : "text-white/85"
          }`}
        >
          <span ref={timecodeRef} className="font-mono tabular-nums">
            00:00:00:00
          </span>

          <span
            className={`font-mono tabular-nums ${
              isLight ? "text-slate-600" : "text-white/75"
            }`}
          >
            {mcuTitles.length} MCU · {catalog.length} total
          </span>

          <button
            type="button"
            onClick={() => scrollTo("#sacred-timeline", -72)}
            className={`inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors cursor-pointer ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            <span>Scroll</span>
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
