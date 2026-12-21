"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { useWatchStore } from "@/store/useWatchStore";

interface CommandPaletteProps {
  catalog: EnrichedMcuTitle[];
  selectedTitle: EnrichedMcuTitle | null;
  onSelectTitle: (title: EnrichedMcuTitle) => void;
  onExpandModal: (title: EnrichedMcuTitle) => void;
}

const SECTION_JUMPS = [
  { id: "hero", label: "Jump to Intro (Iron Man Awakening)", target: "#hero" },
  { id: "snap", label: "Jump to The Snap & Portals", target: "#snap-portal-sequence" },
  { id: "scrubber", label: "Jump to Timeline Scrubber", target: "#timeline-scrubber" },
  { id: "doomsday", label: "Jump to Road to Doomsday Planner", target: "#road-to-doomsday" },
  { id: "ratings", label: "Jump to My Ratings", target: "#my-ratings" },
  { id: "extras", label: "Jump to Infinity Stones & Tier List", target: "#fan-extras" },
  { id: "faq", label: "Jump to FAQ", target: "#faq-section" },
];

export function CommandPalette({
  catalog,
  selectedTitle,
  onSelectTitle,
  onExpandModal,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { scrollTo } = useSmoothScroll();
  const toggleWatched = useWatchStore((s) => s.toggleWatched);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }

      if (e.key === "Escape" && open) {
        setOpen(false);
        return;
      }

      if (isTyping) return;

      if (e.key === "/") {
        e.preventDefault();
        setOpen(true);
        return;
      }

      if (selectedTitle) {
        if (e.key.toLowerCase() === "w") {
          e.preventDefault();
          toggleWatched(selectedTitle.id);
        } else if (e.key.toLowerCase() === "r") {
          e.preventDefault();
          onExpandModal(selectedTitle);
        } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const idx = catalog.findIndex((t) => t.id === selectedTitle.id);
          if (idx >= 0) {
            const nextIdx =
              e.key === "ArrowRight"
                ? Math.min(catalog.length - 1, idx + 1)
                : Math.max(0, idx - 1);
            if (nextIdx !== idx) onSelectTitle(catalog[nextIdx]);
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, selectedTitle, catalog, toggleWatched, onExpandModal, onSelectTitle]);

  const filteredTitles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.slice(0, 8);
    return catalog
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          `phase ${t.phase}`.includes(q) ||
          t.year.includes(q)
      )
      .slice(0, 12);
  }, [catalog, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-20 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search MCU titles, phases, or sections... (Cmd/Ctrl+K)"
                className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border)]">
              <div className="p-2">
                <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Titles
                </p>
                {filteredTitles.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTitle(item);
                      setOpen(false);
                      scrollTo("#sacred-timeline", -48);
                    }}
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[var(--text)] hover:bg-[var(--accent)]/10 cursor-pointer"
                  >
                    <span>{item.title}</span>
                    <span className="font-mono text-[10px] text-[var(--muted)]">
                      PH.0{item.phase} · {item.year}
                    </span>
                  </button>
                ))}
              </div>

              {query.trim() === "" && (
                <div className="p-2">
                  <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                    Sections &amp; Phases
                  </p>
                  {SECTION_JUMPS.map((jump) => (
                    <button
                      key={jump.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        scrollTo(jump.target, -48);
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-mono text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]/10 cursor-pointer"
                    >
                      <span>{jump.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--border)] px-4 py-2 flex flex-wrap gap-4 font-mono text-[10px] text-[var(--muted)]">
              <span>W = Toggle Watched</span>
              <span>R = Rate / Full View</span>
              <span>←/→ = Navigate</span>
              <span>/ = Search</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
