"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

interface PosterCard3DProps {
  title: EnrichedMcuTitle;
  watched: boolean;
  phaseColor: string;
  compact?: boolean;
  className?: string;
}

export function PosterCard3D({
  title,
  watched,
  phaseColor,
  compact = false,
  className = "",
}: PosterCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const { prefersReducedMotion } = useSmoothScroll();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === "touch" || !cardRef.current)
      return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        boxShadow: watched ? `0 12px 28px -10px ${phaseColor}66` : undefined,
      }}
    >
      <PosterArt title={title} watched={watched} compact={compact} />

      {/* Moving Specular Glare */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22) 0%, transparent 58%)`,
          }}
        />
      )}

      {/* Watched Stamp Badge */}
      {watched && (
        <span
          aria-label="Watched"
          className="absolute top-1.5 right-1.5 z-10 inline-flex items-center gap-0.5 rounded-full bg-emerald-500/90 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-wider text-white shadow-sm"
        >
          <Check className="h-2.5 w-2.5" />
          {!compact && <span>Seen</span>}
        </span>
      )}
    </motion.div>
  );
}
