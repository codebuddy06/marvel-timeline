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

const PHASE_TINT_COLORS: Record<number, string> = {
  1: "#d93829",
  2: "#3b82c4",
  3: "#8b5cf6",
  4: "#14b8a6",
  5: "#d97724",
  6: "#db2777",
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
  const progressById = useWatchStore((s) => s.progressById);
  const orderMode = useWatchStore((s) => s.orderMode);
  const characterFilter = useWatchStore((s) => s.characterFilter);
  const { scrollTo, prefersReducedMotion } = useSmoothScroll();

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

  const phaseTint = PHASE_TINT_COLORS[movie.phase] ?? "#d93829";
  const backdropTransitionMs = prefersReducedMotion ? 300 : 900;

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden pt-16 sm:pt-20 pb-[calc(max(3.5vh,36px)+24px)] sm:pb-[calc(max(6vh,40px)+24px)] px-5 sm:px-10"
    >
      {/* Inline SVG Teal-Orange Colour Grade */}
      <svg className="sr-only" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="teal-orange-grade">
            <feColorMatrix
              type="matrix"
              values="1.12 0.04 -0.06 0 0.02
                      0.02 1.02 0.04 0 0.00
                     -0.06 0.06 1.10 0 0.03
                      0    0    0    1 0"
            />
          </filter>
        </defs>
      </svg>

      {/* Dual Stacked Backdrop Layers (900ms crossfade + Ken Burns reset) */}
      <div
        ref={backdropWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
        style={{ filter: "url(#teal-orange-grade)" }}
      >
        {backdropState.slots.map((slot, idx) => {
          const isActive = backdropState.activeSlot === idx;
          if (!slot.url) return null;
          return (
            <div
              key={`${idx}-${slot.id}-${slot.gen}`}
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{
                opacity: isActive ? 0.58 : 0,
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

        {/* ~8% Movie Phase Tint + Heavy Readability Vignette */}
        <div
          className="absolute inset-0 transition-colors duration-700"
          style={{
            background: `radial-gradient(ellipse 80% 70% at 62% 45%, ${phaseTint}14, transparent 72%), linear-gradient(95deg, rgba(7,7,10,0.92) 12%, rgba(7,7,10,0.58) 58%, rgba(7,7,10,0.82) 100%), linear-gradient(180deg, rgba(7,7,10,0.75) 0%, transparent 25%, transparent 70%, rgba(7,7,10,0.94) 100%)`,
          }}
        />
      </div>

      {/* Depth-of-field dust particles */}
      <HeroDustCanvas />

      {/* Horizontal Anamorphic Blue-White Lens-Flare Streak (behind headline) */}
      <div
        ref={flareRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[34%] left-0 right-0 h-[1px] z-10 opacity-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(125,211,252,0.7) 35%, rgba(240,249,255,1) 50%, rgba(125,211,252,0.7) 65%, transparent 100%)",
          boxShadow: "0 0 18px 2px rgba(125,211,252,0.35)",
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

          <p className="text-base sm:text-lg font-medium text-white">
            Every Marvel story in one cut.
          </p>

          <p className="max-w-xl text-sm sm:text-base leading-snug sm:leading-relaxed text-[#c9ccd6]">
            Every film, series and special in the right order. Mark what
            you&apos;ve watched and we&apos;ll plan the rest.
          </p>

          {/* Live Data Chip */}
          <div className="inline-flex items-center rounded-md bg-white/10 px-3 py-1.5 font-mono text-[13px] sm:text-[14px] text-white tabular-nums backdrop-blur-sm">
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
                className="inline-flex items-center gap-2.5 rounded-lg bg-white px-5 py-3 text-[14px] sm:text-[15px] font-medium text-[#07070a] transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Continue: {nextUnwatched.title}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollTo("#road-to-doomsday", -72)}
              className="inline-flex items-center gap-2 rounded-lg bg-white/12 px-5 py-3 text-[14px] sm:text-[15px] font-medium text-white transition-colors hover:bg-white/20 cursor-pointer"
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
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[8px] bg-[#111218] shadow-[0_30px_50px_-15px_rgba(0,0,0,0.85)]">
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
                  <span className="absolute top-3 left-3 z-10 rounded-md bg-black/75 px-2.5 py-1 font-mono text-[12px] font-medium text-white backdrop-blur-md border border-white/15">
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
                className="mx-auto mt-3 h-3 w-4/5 rounded-full bg-black/70 blur-md"
              />
            </button>
          </div>

          <p className="mt-1.5 max-w-[min(58vw,260px)] lg:max-w-[clamp(280px,23.5vw,460px)] truncate font-mono text-[14px] text-[#c9ccd6] tabular-nums">
            {movie.title} · {movie.year} · Phase {movie.phase}
          </p>
        </div>

        {/* Column 3: 72px Gutter reserved for fixed PhaseProgressRail */}
        <div aria-hidden="true" className="hidden lg:block w-[72px]" />
      </div>

      {/* Bottom Cinema Bar (retracting on scroll) */}
      <div
        ref={bottomBarRef}
        className="fixed bottom-0 inset-x-0 z-30 h-[36px] sm:h-[6vh] min-h-[36px] sm:min-h-[40px] flex items-center bg-black/85 border-t border-white/10 px-4 sm:px-8"
      >
        <div className="mx-auto w-full max-w-[1400px] flex items-center justify-between text-[13px] sm:text-[14px] text-white/85">
          <span ref={timecodeRef} className="font-mono tabular-nums">
            00:00:00:00
          </span>

          <span className="font-mono tabular-nums text-white/75">
            {mcuTitles.length} MCU · {catalog.length} total
          </span>

          <button
            type="button"
            onClick={() => scrollTo("#sacred-timeline", -72)}
            className="inline-flex items-center gap-1.5 text-white hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <span>Scroll</span>
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
