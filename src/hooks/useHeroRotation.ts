"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import {
  resolveEligibleHeroLines,
  resolveHeroPoster,
  type HeroLineContext,
  type HeroPosterBadgeKind,
  type ResolvedHeroLine,
} from "../../data/heroLines";

const LAST_LINE_STORAGE_KEY = "multiverse-hero-last-line-id";

function createCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleCurveX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleCurveY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const sampleCurveDerivX = (t: number) =>
    (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleCurveX(t) - x;
      if (Math.abs(err) < 1e-6) break;
      const d = sampleCurveDerivX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sampleCurveY(Math.max(0, Math.min(1, t)));
  };
}

export const HERO_TITLE_EASE = createCubicBezier(0.22, 1, 0.36, 1);

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getHoldDurationMs(
  line: ResolvedHeroLine,
  reducedMotion: boolean
): number {
  if (reducedMotion) return 8000;
  return Math.min(7000, 4500 + line.totalChars * 40);
}

function loadAndDecodeImage(src: string | null): Promise<boolean> {
  if (!src) return Promise.resolve(true);
  if (typeof window === "undefined") return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => resolve(true))
          .catch(() => resolve(true));
      } else {
        resolve(true);
      }
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

async function preloadMovieMedia(
  movie: EnrichedMcuTitle,
  timeoutMs = 1500
): Promise<boolean> {
  if (!movie.posterUrl) return false;
  const mediaPromise = Promise.all([
    loadAndDecodeImage(movie.posterUrl),
    loadAndDecodeImage(movie.backdropUrl),
  ]).then(([posterOk, backdropOk]) => posterOk && backdropOk);

  const timeoutPromise = new Promise<boolean>((resolve) => {
    window.setTimeout(() => resolve(false), timeoutMs);
  });

  return Promise.race([mediaPromise, timeoutPromise]);
}

export interface HeroRotationItem {
  line: ResolvedHeroLine;
  movie: EnrichedMcuTitle;
  badgeKind: HeroPosterBadgeKind;
  badgeText: string | null;
}

export interface HeroRotationElements {
  line1: HTMLSpanElement | null;
  line2: HTMLSpanElement | null;
  line3: HTMLSpanElement | null;
  posterWrap: HTMLDivElement | null;
  posterStreak: HTMLDivElement | null;
  progressBar: HTMLDivElement | null;
  heroFlare: HTMLDivElement | null;
}

interface UseHeroRotationOptions {
  ready: boolean;
  heroRef: React.RefObject<HTMLElement | null>;
  catalog: EnrichedMcuTitle[];
  nextUnwatched: EnrichedMcuTitle;
  doomsdayTitle: EnrichedMcuTitle | null;
  nextUnreleasedTitle: EnrichedMcuTitle | null;
  getFreshContext: () => HeroLineContext;
  context: HeroLineContext;
  prefersReducedMotion: boolean;
}

export function useHeroRotation({
  ready,
  heroRef,
  catalog,
  nextUnwatched,
  doomsdayTitle,
  nextUnreleasedTitle,
  getFreshContext,
  context,
  prefersReducedMotion,
}: UseHeroRotationOptions) {
  const buildEligibleItems = useCallback(
    (ctx: HeroLineContext): HeroRotationItem[] => {
      const lines = resolveEligibleHeroLines(ctx);
      return lines.map((line) => {
        const resolved = resolveHeroPoster(
          line.poster,
          catalog,
          nextUnwatched,
          doomsdayTitle,
          nextUnreleasedTitle,
          ctx.isPostDoomsday
        );
        return {
          line,
          movie: resolved.movie,
          badgeKind: resolved.badgeKind,
          badgeText: resolved.badgeText,
        };
      });
    },
    [catalog, nextUnwatched, doomsdayTitle, nextUnreleasedTitle]
  );

  const eligibleItems = useMemo(
    () => buildEligibleItems(context),
    [buildEligibleItems, context]
  );

  const [activeItem, setActiveItem] = useState<HeroRotationItem>(
    () => eligibleItems[0]
  );
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(false);

  const isTabHidden = useSyncExternalStore(
    (cb) => {
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => document.hidden,
    () => false
  );

  const paused =
    isManuallyPaused || isHovered || isFocused || isTabHidden || isOffscreen;

  const elementsRef = useRef<HeroRotationElements>({
    line1: null,
    line2: null,
    line3: null,
    posterWrap: null,
    posterStreak: null,
    progressBar: null,
    heroFlare: null,
  });

  const registerElements = useCallback(
    (els: Partial<HeroRotationElements>) => {
      elementsRef.current = { ...elementsRef.current, ...els };
    },
    []
  );

  const activeLineIdRef = useRef<number>(eligibleItems[0]?.line.id ?? 1);
  const activeMovieIdRef = useRef<string>(eligibleItems[0]?.movie.id ?? "");
  const queueRef = useRef<number[]>([]);
  const historyRef = useRef<number[]>([]);
  const holdTimerRef = useRef<number | null>(null);
  const progressTweenRef = useRef<gsap.core.Tween | null>(null);
  const transitionTlRef = useRef<gsap.core.Timeline | null>(null);
  const isTransitioningRef = useRef(false);
  const didInitRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // First visit: line 1. Later visits: random non-repeating line.
  useEffect(() => {
    if (didInitRef.current || eligibleItems.length === 0) return;
    didInitRef.current = true;

    let initial = eligibleItems[0];
    if (typeof window !== "undefined") {
      const stored = window.sessionStorage.getItem(LAST_LINE_STORAGE_KEY);
      if (stored !== null) {
        const lastId = Number(stored);
        const candidates = eligibleItems.filter(
          (item) => item.line.id !== lastId
        );
        if (candidates.length > 0) {
          initial = candidates[Math.floor(Math.random() * candidates.length)];
        }
      } else {
        const opener = eligibleItems.find((item) => item.line.id === 1);
        if (opener) initial = opener;
      }
      window.sessionStorage.setItem(
        LAST_LINE_STORAGE_KEY,
        String(initial.line.id)
      );
    }

    activeLineIdRef.current = initial.line.id;
    activeMovieIdRef.current = initial.movie.id;
    setActiveItem(initial);
    queueRef.current = shuffleArray(
      eligibleItems
        .filter((item) => item.movie.id !== initial.movie.id)
        .map((item) => item.line.id)
    );
  }, [eligibleItems]);

  // Keep active item synced when dynamic context ({H}, {N}, nextUnwatched) updates
  useEffect(() => {
    const updated = eligibleItems.find(
      (item) => item.line.id === activeLineIdRef.current
    );
    if (updated) {
      activeMovieIdRef.current = updated.movie.id;
      setActiveItem(updated);
    } else if (eligibleItems.length > 0) {
      activeLineIdRef.current = eligibleItems[0].line.id;
      activeMovieIdRef.current = eligibleItems[0].movie.id;
      setActiveItem(eligibleItems[0]);
    }
  }, [eligibleItems]);

  // Offscreen detection
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsOffscreen(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [heroRef]);

  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    progressTweenRef.current?.pause();
  }, []);

  const startHoldCycleRef = useRef<(item: HeroRotationItem) => void>(() => {});

  const pickNextCandidate = useCallback(
    (
      freshItems: HeroRotationItem[],
      direction: "next" | "prev",
      skipLineIds: Set<number>
    ): HeroRotationItem | null => {
      if (freshItems.length <= 1) return null;

      if (direction === "prev" && historyRef.current.length > 0) {
        while (historyRef.current.length > 0) {
          const prevId = historyRef.current.pop()!;
          if (skipLineIds.has(prevId)) continue;
          const found = freshItems.find((i) => i.line.id === prevId);
          if (found && found.movie.id !== activeMovieIdRef.current) {
            return found;
          }
        }
      }

      const validPool = freshItems.filter(
        (item) =>
          !skipLineIds.has(item.line.id) &&
          item.movie.id !== activeMovieIdRef.current
      );
      const fallbackPool =
        validPool.length > 0
          ? validPool
          : freshItems.filter(
              (item) =>
                !skipLineIds.has(item.line.id) &&
                item.line.id !== activeLineIdRef.current
            );

      if (fallbackPool.length === 0) return null;

      const validIds = new Set(fallbackPool.map((i) => i.line.id));
      let nextQueue = queueRef.current.filter((id) => validIds.has(id));
      if (nextQueue.length === 0) {
        nextQueue = shuffleArray(fallbackPool.map((i) => i.line.id));
      }

      const chosenId = nextQueue[0];
      queueRef.current = nextQueue.slice(1);
      return freshItems.find((i) => i.line.id === chosenId) ?? fallbackPool[0];
    },
    []
  );

  const runSwap = useCallback(
    async (direction: "next" | "prev") => {
      if (isTransitioningRef.current) return;
      clearTimers();

      const freshItems = buildEligibleItems(getFreshContext());
      if (freshItems.length <= 1) return;

      isTransitioningRef.current = true;
      const skipIds = new Set<number>();
      let chosen: HeroRotationItem | null = null;

      // Try candidates until one's poster + backdrop decode within 1.5s
      for (let attempt = 0; attempt < freshItems.length; attempt++) {
        const candidate = pickNextCandidate(freshItems, direction, skipIds);
        if (!candidate) break;
        const ok = await preloadMovieMedia(candidate.movie, 1500);
        if (!isMountedRef.current) return;
        if (ok) {
          chosen = candidate;
          break;
        }
        skipIds.add(candidate.line.id);
      }

      if (!chosen) {
        isTransitioningRef.current = false;
        if (!paused) startHoldCycleRef.current(activeItem);
        return;
      }

      if (direction === "next") {
        historyRef.current.push(activeLineIdRef.current);
        if (historyRef.current.length > 25) historyRef.current.shift();
      }

      const nextTarget = chosen;
      const els = elementsRef.current;

      if (prefersReducedMotion) {
        const fadeEls = [els.line1, els.line2, els.line3, els.posterWrap].filter(
          Boolean
        );
        gsap.to(fadeEls, {
          opacity: 0,
          duration: 0.15,
          ease: "none",
          onComplete: () => {
            activeLineIdRef.current = nextTarget.line.id;
            activeMovieIdRef.current = nextTarget.movie.id;
            if (typeof window !== "undefined") {
              window.sessionStorage.setItem(
                LAST_LINE_STORAGE_KEY,
                String(nextTarget.line.id)
              );
            }
            setActiveItem(nextTarget);
            requestAnimationFrame(() => {
              gsap.to(fadeEls, {
                opacity: 1,
                duration: 0.15,
                ease: "none",
                onComplete: () => {
                  isTransitioningRef.current = false;
                  startHoldCycleRef.current(nextTarget);
                },
              });
            });
          },
        });
        return;
      }

      transitionTlRef.current?.kill();
      const headlineEls = [els.line1, els.line2, els.line3].filter(Boolean);

      // Sweep hero flare + poster streak once at swap
      if (els.heroFlare) {
        gsap.killTweensOf(els.heroFlare);
        gsap.fromTo(
          els.heroFlare,
          { xPercent: -110, opacity: 0 },
          {
            xPercent: 110,
            keyframes: [
              { opacity: 0.25, duration: 0.35 },
              { opacity: 0, duration: 0.35 },
            ],
            duration: 0.7,
            ease: "power2.inOut",
          }
        );
      }

      if (els.posterStreak) {
        gsap.killTweensOf(els.posterStreak);
        gsap.fromTo(
          els.posterStreak,
          { xPercent: -120, opacity: 0 },
          {
            xPercent: 120,
            keyframes: [
              { opacity: 0.22, duration: 0.32 },
              { opacity: 0, duration: 0.33 },
            ],
            duration: 0.65,
            ease: "power2.inOut",
          }
        );
      }

      const exitTl = gsap.timeline({
        onComplete: () => {
          activeLineIdRef.current = nextTarget.line.id;
          activeMovieIdRef.current = nextTarget.movie.id;
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(
              LAST_LINE_STORAGE_KEY,
              String(nextTarget.line.id)
            );
          }
          setActiveItem(nextTarget);

          requestAnimationFrame(() => {
            const curEls = elementsRef.current;
            const enterCaps = [curEls.line1, curEls.line3].filter(Boolean);
            const enterAccent = curEls.line2;
            const enterPoster = curEls.posterWrap;

            const enterTl = gsap.timeline({
              onComplete: () => {
                isTransitioningRef.current = false;
                startHoldCycleRef.current(nextTarget);
              },
            });
            transitionTlRef.current = enterTl;

            if (enterCaps.length > 0) {
              enterTl.fromTo(
                enterCaps,
                {
                  y: 28,
                  clipPath: "inset(100% 0 0 0)",
                  filter: "blur(8px)",
                  letterSpacing: "0.05em",
                  opacity: 0,
                },
                {
                  y: 0,
                  clipPath: "inset(0% 0 0 0)",
                  filter: "blur(0px)",
                  letterSpacing: "0em",
                  opacity: 1,
                  duration: 0.75,
                  stagger: 0.09,
                  ease: HERO_TITLE_EASE,
                },
                0
              );
            }

            if (enterAccent) {
              enterTl
                .fromTo(
                  enterAccent,
                  {
                    y: 28,
                    clipPath: "inset(100% 0 0 0)",
                    filter: "blur(8px)",
                    opacity: 0,
                    textShadow: "0 0 0px rgba(217,56,41,0)",
                  },
                  {
                    y: 0,
                    clipPath: "inset(0% 0 0 0)",
                    filter: "blur(0px)",
                    opacity: 1,
                    duration: 0.75,
                    ease: HERO_TITLE_EASE,
                  },
                  0.18
                )
                .to(
                  enterAccent,
                  {
                    textShadow: "0 0 24px rgba(217,56,41,0.35)",
                    duration: 0.35,
                    ease: HERO_TITLE_EASE,
                  },
                  0.45
                )
                .to(
                  enterAccent,
                  {
                    textShadow: "0 0 0px rgba(217,56,41,0)",
                    duration: 0.4,
                    ease: HERO_TITLE_EASE,
                  },
                  0.8
                );
            }

            if (enterPoster) {
              enterTl.fromTo(
                enterPoster,
                {
                  opacity: 0,
                  scale: 1.04,
                  y: 0,
                  filter: "blur(8px)",
                },
                {
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  filter: "blur(0px)",
                  duration: 0.75,
                  ease: HERO_TITLE_EASE,
                },
                0.18
              );
            }
          });
        },
      });
      transitionTlRef.current = exitTl;

      // t=0 to 450ms: Headline & poster exit together
      if (headlineEls.length > 0) {
        exitTl.to(
          headlineEls,
          {
            y: -12,
            filter: "blur(6px)",
            opacity: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: HERO_TITLE_EASE,
          },
          0
        );
      }

      if (els.posterWrap) {
        exitTl.to(
          els.posterWrap,
          {
            opacity: 0,
            scale: 0.98,
            y: -8,
            filter: "blur(4px)",
            duration: 0.45,
            ease: HERO_TITLE_EASE,
          },
          0
        );
      }
    },
    [
      activeItem,
      buildEligibleItems,
      clearTimers,
      getFreshContext,
      paused,
      pickNextCandidate,
      prefersReducedMotion,
    ]
  );

  const startHoldCycle = useCallback(
    (item: HeroRotationItem) => {
      clearTimers();
      if (!ready || paused || isTransitioningRef.current) return;

      const durationMs = getHoldDurationMs(item.line, prefersReducedMotion);

      // Proactively preload the peeked next item in background
      const peekId = queueRef.current[0];
      if (peekId !== undefined) {
        const peekItem = eligibleItems.find((i) => i.line.id === peekId);
        if (peekItem) {
          void preloadMovieMedia(peekItem.movie, 2500);
        }
      }

      const progressEl = elementsRef.current.progressBar;
      if (progressEl && !prefersReducedMotion) {
        progressTweenRef.current?.kill();
        progressTweenRef.current = gsap.fromTo(
          progressEl,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: durationMs / 1000,
            ease: "none",
          }
        );
      }

      holdTimerRef.current = window.setTimeout(() => {
        void runSwap("next");
      }, durationMs);
    },
    [ready, paused, prefersReducedMotion, clearTimers, eligibleItems, runSwap]
  );

  useEffect(() => {
    startHoldCycleRef.current = startHoldCycle;
  }, [startHoldCycle]);

  useEffect(() => {
    if (!ready) return;
    if (paused) {
      clearTimers();
    } else if (!isTransitioningRef.current) {
      startHoldCycle(activeItem);
    }
    return () => {
      clearTimers();
    };
  }, [ready, paused, activeItem, clearTimers, startHoldCycle]);

  useEffect(() => {
    return () => {
      clearTimers();
      progressTweenRef.current?.kill();
      transitionTlRef.current?.kill();
    };
  }, [clearTimers]);

  const togglePause = useCallback(() => {
    setIsManuallyPaused((p) => !p);
  }, []);

  const next = useCallback(() => {
    void runSwap("next");
  }, [runSwap]);

  const prev = useCallback(() => {
    void runSwap("prev");
  }, [runSwap]);

  return {
    line: activeItem.line,
    movie: activeItem.movie,
    badgeKind: activeItem.badgeKind,
    badgeText: activeItem.badgeText,
    eligibleLines: eligibleItems.map((i) => i.line),
    paused,
    isManuallyPaused,
    togglePause,
    setHovered: setIsHovered,
    setFocused: setIsFocused,
    next,
    prev,
    registerElements,
  };
}
