"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const PORTAL_IDS = [
  "iron-man",
  "captain-america-the-first-avenger",
  "thor",
  "black-panther",
  "doctor-strange",
  "spider-man-no-way-home",
];

const SNAP_IDS = [
  "avengers-infinity-war",
  "black-panther",
  "guardians-of-the-galaxy",
  "doctor-strange",
  "the-avengers",
  "iron-man",
];

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export function SnapPortalSequence({
  catalog,
  onSelectTitle,
}: {
  catalog: EnrichedMcuTitle[];
  onSelectTitle?: (title: EnrichedMcuTitle) => void;
}) {
  const portalPosters = useMemo(
    () =>
      PORTAL_IDS.map((id) => catalog.find((t) => t.id === id)).filter(
        (t): t is EnrichedMcuTitle => Boolean(t)
      ),
    [catalog]
  );

  const snapShards = useMemo(
    () =>
      SNAP_IDS.map((id) => catalog.find((t) => t.id === id)).filter(
        (t): t is EnrichedMcuTitle => Boolean(t)
      ),
    [catalog]
  );
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snapStageRef = useRef<HTMLDivElement>(null);
  const portalStageRef = useRef<HTMLDivElement>(null);
  const originCircleRef = useRef<HTMLDivElement>(null);
  const dustTriggeredRef = useRef(false);
  const { prefersReducedMotion, scrollTo } = useSmoothScroll();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);
    let particles: DustParticle[] = [];
    let rafId = 0;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.008;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const spawnSnapDust = () => {
      const colors = ["#d4a34a", "#a855f7", "#cbd5e1", "#c83e37"];
      const burst: DustParticle[] = [];
      for (let i = 0; i < 95; i++) {
        burst.push({
          x: width * (0.25 + Math.random() * 0.5),
          y: height * (0.2 + Math.random() * 0.45),
          vx: (Math.random() - 0.15) * 2.2,
          vy: -(Math.random() * 1.4 + 0.35),
          size: Math.random() * 2.4 + 0.8,
          alpha: Math.random() * 0.8 + 0.2,
          color: colors[i % colors.length],
        });
      }
      particles = burst;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top 65%",
      end: "bottom 40%",
      onUpdate: (self) => {
        const p = self.progress;
        if (p > 0.14 && p < 0.45 && !dustTriggeredRef.current) {
          dustTriggeredRef.current = true;
          spawnSnapDust();
        }
      },
      onLeaveBack: () => {
        dustTriggeredRef.current = false;
      },
    });

    const gsapCtx = gsap.context(() => {
      if (snapStageRef.current) {
        gsap.fromTo(
          ".snap-shard-vanish",
          { opacity: 1, y: 0, scale: 1 },
          {
            opacity: 0.2,
            y: -22,
            scale: 0.93,
            ease: "none",
            scrollTrigger: {
              trigger: snapStageRef.current,
              start: "top 65%",
              end: "bottom 45%",
              scrub: true,
            },
          }
        );
      }

      if (portalStageRef.current) {
        gsap.from(".portal-hero-card", {
          scale: 0.76,
          opacity: 0,
          y: 36,
          stagger: 0.08,
          duration: 0.9,
          ease: "expo.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: portalStageRef.current,
            start: "top 75%",
            once: true,
          },
        });
      }

      if (originCircleRef.current) {
        gsap.from(originCircleRef.current, {
          scale: 0.6,
          opacity: 0,
          duration: 0.9,
          ease: "expo.out",
          scrollTrigger: {
            trigger: originCircleRef.current,
            start: "top 85%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => {
      st.kill();
      gsapCtx.revert();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [prefersReducedMotion]);

  return (
    <section
      id="snap-portal-sequence"
      ref={sectionRef}
      className="relative z-10 overflow-hidden border-t border-[var(--border)] px-5 sm:px-10 pt-24 pb-0"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full z-20"
      />

      <div className="relative z-10 mx-auto max-w-6xl space-y-28 sm:space-y-36">
        {/* ACT I: THANOS SNAPS */}
        <div
          ref={snapStageRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-secondary)]" />
              <span>Sequence 01 · The Decimation</span>
            </div>

            <h2 className="font-display text-4xl sm:text-6xl uppercase leading-[0.9] text-[var(--text)]">
              One Snap.
              <span className="block text-[var(--muted)]">
                Half the Universe Fades.
              </span>
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--muted)]">
              Scroll downward as Thanos claims the six Infinity Stones—dust
              peels across the Sacred Timeline until the surviving Avengers risk
              everything to bring them back.
            </p>

            {/* Six Infinity Stone Glints */}
            <div className="flex items-center gap-3 pt-2">
              {[
                { name: "Mind", color: "#facc15" },
                { name: "Soul", color: "#f97316" },
                { name: "Reality", color: "#ef4444" },
                { name: "Power", color: "#a855f7" },
                { name: "Space", color: "#3b82f6" },
                { name: "Time", color: "#22c55e" },
              ].map((stone) => (
                <button
                  key={stone.name}
                  type="button"
                  title={`${stone.name} Stone — View Achievements`}
                  aria-label={`${stone.name} Stone achievement`}
                  onClick={() => scrollTo("#fan-extras", -48)}
                  className="h-3.5 w-3.5 rounded-full transition-transform duration-300 hover:scale-150 cursor-pointer"
                    style={{
                      backgroundColor: stone.color,
                      boxShadow: `0 0 14px ${stone.color}`,
                    }}
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-3 sm:grid-cols-6 gap-3">
            {snapShards.map((item, idx) => {
              const isSnapped = idx % 2 === 1;
              return (
                <button
                  key={`snap-${item.id}`}
                  type="button"
                  onClick={() => onSelectTitle?.(item)}
                  aria-label={`Inspect ${item.title}`}
                  className={`text-left transition-transform duration-300 hover:-translate-y-1 cursor-pointer ${isSnapped ? "snap-shard-vanish" : ""
                    }`}
                >
                  <PosterArt title={item} compact watched={!isSnapped} />
                </button>
              );
            })}
          </div>
        </div>

        {/* ACT II: PORTALS OPEN — HEROES ARRIVE */}
        <div
          ref={portalStageRef}
          className="relative flex flex-col items-center text-center"
        >
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-secondary)]" />
            <span>Sequence 02 · Portals Open</span>
          </div>

          <h2 className="mt-4 font-display text-4xl sm:text-6xl uppercase leading-[0.9] text-[var(--text)]">
            On Your Left.
          </h2>
          <p className="mt-4 max-w-xl text-sm sm:text-base text-[var(--muted)]">
            Golden rings tear open across worlds—heroes assemble out of the
            sparks and converge into the timeline spine below.
          </p>

          {/* Portal Spark Ring + Emerging Hero Posters */}
          <div className="relative mt-12 w-full max-w-4xl py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] sm:h-[420px] sm:w-[420px] rounded-full border border-[var(--accent-secondary)]/55 animate-slow-spin"
              style={{
                boxShadow:
                  "0 0 60px -12px rgba(212, 163, 74, 0.35), inset 0 0 40px -15px rgba(212, 163, 74, 0.25)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[240px] w-[240px] sm:h-[340px] sm:w-[340px] rounded-full border border-dashed border-[var(--accent-secondary)]/55 animate-slow-spin-reverse"
            />

            <div className="relative z-10 grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
              {portalPosters.map((item) => (
                <button
                  key={`portal-${item.id}`}
                  type="button"
                  onClick={() => onSelectTitle?.(item)}
                  aria-label={`Inspect ${item.title}`}
                  className="portal-hero-card text-left transition-transform duration-300 hover:-translate-y-1.5 cursor-pointer"
                >
                  <PosterArt title={item} compact />
                </button>
              ))}
            </div>
          </div>

          {/* THE CENTRAL ORIGIN CIRCLE — Where the Sacred Timeline Line Begins */}
          <div
            ref={originCircleRef}
            className="relative mt-14 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => scrollTo("#sacred-timeline", -20)}
              aria-label="Begin Sacred Timeline"
              className="group relative grid h-20 w-20 place-items-center rounded-full border border-[var(--accent)] bg-[var(--surface-elevated)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{
                boxShadow:
                  "0 0 40px -6px var(--glow), inset 0 0 18px -6px var(--glow)",
              }}
            >
              <span
                aria-hidden="true"
                className="absolute -inset-3 rounded-full border border-dashed border-[var(--border)] animate-slow-spin"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text)]">
                Origin
              </span>
            </button>
            <div
              aria-hidden="true"
              className="h-16 w-[2px] bg-gradient-to-b from-[var(--accent)] to-[var(--border)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
