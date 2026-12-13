"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

gsap.registerPlugin(ScrollTrigger);

interface Spark {
  x: number;
  y: number;
  len: number;
  speed: number;
  angle: number;
  hue: "gold" | "cyan" | "crimson";
}

export function IronManScrollCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const { prefersReducedMotion } = useSmoothScroll();
  const theme = useWatchStore((s) => s.theme);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const sparks: Spark[] = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: Math.random() * 44 + 16,
      speed: Math.random() * 0.004 + 0.0015,
      angle: -0.35 + (Math.random() - 0.5) * 0.12,
      hue:
        Math.random() > 0.6
          ? "gold"
          : Math.random() > 0.35
            ? "cyan"
            : "crimson",
    }));

    let rafId = 0;
    let time = 0;

    const drawScene = () => {
      time += 0.016;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressRef.current = p;
      const isDark = theme === "dark-cosmic";

      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric opacity: stronger during intro, softer under timeline
      const globalFade = isDark
        ? p < 0.18
          ? 0.9
          : Math.max(0.28, 0.9 - (p - 0.18) * 1.4)
        : 0.16;

      ctx.save();
      ctx.globalAlpha = globalFade;

      const cx = width * (p < 0.25 ? 0.65 : 0.5);
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      // Stage 1 & 2: Rotating HUD Targeting Rings & Arc Reactor Core
      const reactorScale = 0.72 + Math.sin(p * Math.PI) * 0.45;
      const outerR = minDim * 0.26 * reactorScale;

      // Ambient Crimson + Gold Halo
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, outerR * 1.9);
      halo.addColorStop(0, "rgba(125, 211, 252, 0.24)");
      halo.addColorStop(0.35, "rgba(212, 163, 74, 0.14)");
      halo.addColorStop(0.68, "rgba(200, 62, 55, 0.10)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Rotating segmented Arc Reactor ring (scrubbed by scroll + gentle idle)
      const rot = p * Math.PI * 3.5 + time * 0.18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      for (let i = 0; i < 10; i++) {
        const a0 = (i * Math.PI * 2) / 10 + 0.08;
        const a1 = ((i + 1) * Math.PI * 2) / 10 - 0.08;
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.58, a0, a1);
        ctx.strokeStyle =
          p < 0.22
            ? "rgba(212, 163, 74, 0.48)"
            : "rgba(125, 211, 252, 0.55)";
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();

      // Outer dashed HUD ring (counter-rotating)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-rot * 0.65);
      ctx.setLineDash([8, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(212, 163, 74, 0.3)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Center Reactor Core Glow
      const coreGlow = ctx.createRadialGradient(
        cx,
        cy,
        0,
        cx,
        cy,
        outerR * 0.36
      );
      coreGlow.addColorStop(0, "rgba(224, 247, 255, 0.85)");
      coreGlow.addColorStop(0.45, "rgba(56, 189, 248, 0.35)");
      coreGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Stage 3: Repulsor Flight Energy Streaks (intensity ramps during mid-scroll)
      const flightIntensity = Math.min(1, p * 2.4);
      if (flightIntensity > 0.05 && !prefersReducedMotion) {
        for (const s of sparks) {
          s.x += s.speed * (1 + p * 3.5);
          s.y += Math.sin(s.angle) * s.speed * (1 + p * 3.5);
          if (s.x > 1.15) {
            s.x = -0.15;
            s.y = Math.random();
          }
          if (s.y < -0.1 || s.y > 1.1) {
            s.y = Math.random();
          }

          const sx = s.x * width;
          const sy = s.y * height;
          const ex = sx - Math.cos(s.angle) * s.len * (0.6 + p);
          const ey = sy - Math.sin(s.angle) * s.len * (0.6 + p);

          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.strokeStyle =
            s.hue === "gold"
              ? `rgba(212, 163, 74, ${0.28 * flightIntensity})`
              : s.hue === "cyan"
                ? `rgba(125, 211, 252, ${0.24 * flightIntensity})`
                : `rgba(200, 62, 55, ${0.26 * flightIntensity})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawScene);
      }
    };

    drawScene();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [prefersReducedMotion, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
