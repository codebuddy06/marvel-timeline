"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { PosterArt } from "@/components/posters/PosterArt";

type TierKey = "S" | "A" | "B" | "C" | "D" | "F";
const TIERS: Array<{ key: TierKey; color: string }> = [
  { key: "S", color: "#ef4444" },
  { key: "A", color: "#f97316" },
  { key: "B", color: "#eab308" },
  { key: "C", color: "#22c55e" },
  { key: "D", color: "#38bdf8" },
  { key: "F", color: "#a855f7" },
];

export function FanExtrasSection({ catalog }: { catalog: EnrichedMcuTitle[] }) {
  const mainTitles = useMemo(
    () => catalog.filter((t) => !t.isLegacy && !t.isXMen),
    [catalog]
  );

  // Tier list state (default pool = first 12 titles)
  const [tierAssignments, setTierAssignments] = useState<Record<string, TierKey>>({});
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [activeTierBrush, setActiveTierBrush] = useState<TierKey>("S");

  const poolTitles = useMemo(() => mainTitles.slice(0, 14), [mainTitles]);

  const exportTierListPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#08090e";
    ctx.fillRect(0, 0, 960, 560);
    ctx.fillStyle = "#f2f0eb";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("MCU TIER LIST — MULTIVERSE TIMELINE", 32, 46);

    TIERS.forEach((tier, rowIdx) => {
      const y = 70 + rowIdx * 76;
      ctx.fillStyle = tier.color;
      ctx.fillRect(32, y, 68, 66);
      ctx.fillStyle = "#08090e";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(tier.key, 56, y + 43);

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(108, y, 820, 66);

      const items = poolTitles.filter((t) => tierAssignments[t.id] === tier.key);
      ctx.fillStyle = "#f2f0eb";
      ctx.font = "14px sans-serif";
      const line = items.map((i) => i.title).join("  ·  ");
      ctx.fillText(line.slice(0, 95) || "—", 124, y + 38);
    });

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "mcu-tier-list.png";
    a.click();
  };

  return (
    <section
      id="fan-extras"
      className="mx-auto w-full max-w-6xl px-5 sm:px-10 py-20 border-t border-[var(--border)] space-y-16"
    >

      {/* S-F Tier-List Maker */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
              Drag &amp; Drop or Tap to Assign
            </p>
            <h3 className="font-display text-3xl uppercase text-[var(--text)]">
              MCU Tier-List Maker
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-[var(--border)] p-1">
              {TIERS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTierBrush(t.key)}
                  className={`h-6 w-6 rounded-full font-mono text-[11px] font-bold cursor-pointer ${activeTierBrush === t.key
                    ? "ring-2 ring-white text-black"
                    : "opacity-70 text-black"
                    }`}
                  style={{ backgroundColor: t.color }}
                >
                  {t.key}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={exportTierListPng}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--bg)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export PNG</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {TIERS.map((tier) => {
            const items = poolTitles.filter(
              (t) => tierAssignments[t.id] === tier.key
            );
            return (
              <div
                key={tier.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    setTierAssignments((prev) => ({
                      ...prev,
                      [draggedId]: tier.key,
                    }));
                    setDraggedId(null);
                  }
                }}
                className="flex items-stretch rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 overflow-hidden min-h-[54px]"
              >
                <div
                  className="w-12 shrink-0 grid place-items-center font-display text-xl text-black"
                  style={{ backgroundColor: tier.color }}
                >
                  {tier.key}
                </div>
                <div className="flex-1 flex flex-wrap items-center gap-2 p-2.5">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={() => setDraggedId(item.id)}
                      title={`${item.title} (click to remove)`}
                      aria-label={`Remove ${item.title} from tier ${tier.key}`}
                      onClick={() =>
                        setTierAssignments((prev) => {
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        })
                      }
                      className="group relative w-12 sm:w-14 shrink-0 rounded-lg overflow-hidden transition-transform hover:scale-105 cursor-pointer"
                    >
                      <PosterArt title={item} compact watched />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Unassigned Poster Pool */}
        <div className="flex flex-wrap gap-3 pt-2">
          {poolTitles
            .filter((t) => !tierAssignments[t.id])
            .map((item) => (
              <button
                key={item.id}
                type="button"
                draggable
                onDragStart={() => setDraggedId(item.id)}
                title={`Assign ${item.title} to Tier ${activeTierBrush}`}
                aria-label={`Assign ${item.title} to Tier ${activeTierBrush}`}
                onClick={() =>
                  setTierAssignments((prev) => ({
                    ...prev,
                    [item.id]: activeTierBrush,
                  }))
                }
                className="group w-16 sm:w-20 shrink-0 text-left transition-transform hover:-translate-y-1 cursor-grab active:cursor-grabbing"
              >
                <PosterArt title={item} compact watched />
                <p className="mt-1 text-[11px] text-[var(--muted)] group-hover:text-[var(--text)] truncate text-center">
                  {item.title}
                </p>
              </button>
            ))}
        </div>
      </div>
    </section>
  );
}
