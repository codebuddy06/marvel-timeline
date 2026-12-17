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
  prefersReducedMotion: boolean;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  velocityRef: { current: 0 },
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

  useEffect(() => {
    if (prefersReducedMotion) {
      lenisRef.current = null;
      return;
    }

    const lenisInstance = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.3,
      prevent: (node) => {
        if (node === document.documentElement || node === document.body) {
          return false;
        }
        if (
          node.hasAttribute("data-lenis-prevent") ||
          node.getAttribute("role") === "dialog" ||
          node.getAttribute("aria-modal") === "true"
        ) {
          return true;
        }
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        return (
          (overflowY === "auto" ||
            overflowY === "scroll" ||
            overflowY === "overlay") &&
          node.scrollHeight > node.clientHeight
        );
      },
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
    gsap.ticker.lagSmoothing(500, 33);

    // Keep Lenis max scroll & ScrollTrigger synced if sections expand/collapse or finish layout
    let resizeRaf = 0;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            window.cancelAnimationFrame(resizeRaf);
            resizeRaf = window.requestAnimationFrame(() => {
              lenisInstance.resize();
              ScrollTrigger.refresh();
            });
          })
        : null;
    ro?.observe(document.body);

    return () => {
      window.cancelAnimationFrame(resizeRaf);
      ro?.disconnect();
      gsap.ticker.remove(tick);
      lenisInstance.off("scroll", onScroll);
      lenisInstance.destroy();
      lenisRef.current = null;
    };
  }, [prefersReducedMotion]);

  const scrollTo = useCallback(
    (target: string | HTMLElement, offset = -64) => {
      const el =
        typeof target === "string" ? document.querySelector(target) : target;
      if (!el) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(el as HTMLElement, { offset });
      } else {
        el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    },
    [prefersReducedMotion]
  );

  return (
    <SmoothScrollContext.Provider
      value={{ scrollTo, velocityRef, prefersReducedMotion }}
    >
      {children}
    </SmoothScrollContext.Provider>
  );
}
