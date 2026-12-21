"use client";

import { useEffect, useRef } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  blurred: boolean;
}

export function HeroDustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { prefersReducedMotion } = useSmoothScroll();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let width = 0;
    let height = 0;

    const resize = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const motes: DustMote[] = Array.from({ length: 24 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(Math.random() * 0.28 + 0.08),
      r: idx % 3 === 0 ? Math.random() * 2.4 + 1.6 : Math.random() * 1.3 + 0.6,
      alpha: Math.random() * 0.35 + 0.12,
      blurred: idx % 3 === 0,
    }));

    let rafId = 0;
    let isVisible = true;

    const render = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      const isLight = useWatchStore.getState().theme === "bright-glow";
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;

        if (m.blurred) {
          ctx.fillStyle = isLight
            ? `rgba(217, 119, 6, ${m.alpha * 0.25})`
            : `rgba(180, 215, 255, ${m.alpha * 0.35})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isLight
          ? `rgba(15, 23, 42, ${m.alpha * 0.26})`
          : `rgba(240, 232, 220, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(render);
    };

    const obs =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const visible = Boolean(entries[0]?.isIntersecting);
              if (visible === isVisible) return;
              isVisible = visible;
              if (isVisible && rafId === 0) {
                rafId = window.requestAnimationFrame(render);
              }
            },
            { threshold: 0 }
          )
        : null;
    obs?.observe(canvas);

    rafId = window.requestAnimationFrame(render);

    return () => {
      obs?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-10"
    />
  );
}
