"use client";

import Image from "next/image";
import type { EnrichedMcuTitle } from "@/lib/mcu";

interface PosterArtProps {
  title: EnrichedMcuTitle;
  watched?: boolean;
  compact?: boolean;
  className?: string;
}

export function PosterArt({
  title,
  watched = true,
  compact = false,
  className = "",
}: PosterArtProps) {
  const { posterMeta } = title;

  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-lg border border-[var(--border)] select-none transition-[filter,opacity] duration-200 ${
        watched
          ? "saturate-100 brightness-100"
          : "saturate-[0.45] brightness-[0.84]"
      } ${className}`}
      style={{
        background: `linear-gradient(155deg, ${posterMeta.bgFrom} 0%, ${posterMeta.bgTo} 100%)`,
      }}
    >
      {title.posterUrl ? (
        <Image
          src={title.posterUrl}
          alt={`${title.title} poster`}
          fill
          loading="lazy"
          sizes={compact ? "140px" : "(max-width: 768px) 32vw, 210px"}
          className="object-cover"
        />
      ) : (
        <div className="relative flex h-full flex-col justify-between p-3 text-white">
          <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.2em] opacity-70">
            <span>PH.0{title.phase}</span>
            <span>{title.year}</span>
          </div>
          <div>
            <div
              className="mb-1.5 h-[1px] w-6"
              style={{ backgroundColor: posterMeta.accent }}
            />
            <p
              className={`font-display uppercase leading-[0.95] ${
                compact ? "text-sm" : "text-lg"
              }`}
            >
              {title.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
