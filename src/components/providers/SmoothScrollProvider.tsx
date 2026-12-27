"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  scrollTo: (target: string | HTMLElement, offset?: number) => void;
  velocityRef: React.MutableRefObject<number>;
  isProgrammaticScrollRef: React.MutableRefObject<boolean>;
  prefersReducedMotion: boolean;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  velocityRef: { current: 0 },
  isProgrammaticScrollRef: { current: false },
  prefersReducedMotion: false,
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const lenisRef = useRef<Lenis | null>(null);
  const velocityRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const pendingRefreshRef = useRef(false);
  const jumpTimerRef = useRef<number | null>(null);

  const finishProgrammaticJump = useCallback(() => {
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
    if (!isProgrammaticScrollRef.current) return;
    isProgrammaticScrollRef.current = false;
    window.dispatchEvent(new CustomEvent("multiverse:scroll-jump-end"));
    window.requestAnimationFrame(() => {
      if (pendingRefreshRef.current) {
        pendingRefreshRef.current = false;
        lenisRef.current?.resize();
        ScrollTrigger.refresh();
      } else {
        ScrollTrigger.update();
      }
    });
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      lenisRef.current = null;
      return;
    }

    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenisInstance = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1.0,
      prevent: (node) =>
        node.hasAttribute("data-lenis-prevent") ||
        node.getAttribute("role") === "dialog" ||
        node.getAttribute("aria-modal") === "true",
    });

    lenisRef.current = lenisInstance;

    const onScroll = ({ velocity }: { velocity: number }) => {
      velocityRef.current = velocity;
      ScrollTrigger.update();
    };

    lenisInstance.on("scroll", onScroll);

    const tick = (time: number) => {
      lenisInstance.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Keep Lenis max scroll & ScrollTrigger synced if sections expand/collapse or finish layout
    let resizeRaf = 0;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (isProgrammaticScrollRef.current) {
              pendingRefreshRef.current = true;
              return;
            }
            window.cancelAnimationFrame(resizeRaf);
            resizeRaf = window.requestAnimationFrame(() => {
              lenisInstance.resize();
              ScrollTrigger.refresh();
            });
          })
        : null;
    ro?.observe(document.body);

    const onUserInterrupt = () => {
      if (isProgrammaticScrollRef.current) {
        finishProgrammaticJump();
      }
    };
    window.addEventListener("wheel", onUserInterrupt, { passive: true });
    window.addEventListener("touchstart", onUserInterrupt, { passive: true });

    return () => {
      window.cancelAnimationFrame(resizeRaf);
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = null;
      }
      window.removeEventListener("wheel", onUserInterrupt);
      window.removeEventListener("touchstart", onUserInterrupt);
      ro?.disconnect();
      gsap.ticker.remove(tick);
      lenisInstance.off("scroll", onScroll);
      lenisInstance.destroy();
      lenisRef.current = null;
    };
  }, [prefersReducedMotion, finishProgrammaticJump]);

  const scrollTo = useCallback(
    (target: string | HTMLElement, offset = -64) => {
      const el =
        typeof target === "string" ? document.querySelector(target) : target;
      if (!el) return;

      if (lenisRef.current && !prefersReducedMotion) {
        const dist = Math.abs(el.getBoundingClientRect().top + offset);
        const duration = Math.min(1.25, Math.max(0.55, 0.48 + dist / 24000));

        if (jumpTimerRef.current !== null) {
          window.clearTimeout(jumpTimerRef.current);
        }
        isProgrammaticScrollRef.current = true;
        jumpTimerRef.current = window.setTimeout(
          finishProgrammaticJump,
          duration * 1000 + 200
        );

        lenisRef.current.scrollTo(el as HTMLElement, {
          offset,
          duration,
          easing: (t: number) =>
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
          onComplete: finishProgrammaticJump,
        });
      } else {
        el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    },
    [prefersReducedMotion, finishProgrammaticJump]
  );

  return (
    <SmoothScrollContext.Provider
      value={{
        scrollTo,
        velocityRef,
        isProgrammaticScrollRef,
        prefersReducedMotion,
      }}
    >
      {children}
    </SmoothScrollContext.Provider>
  );
}
