"use client";

import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useWatchStore } from "@/store/useWatchStore";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

const emptySubscribe = () => () => {};

interface NavbarProps {
  watchedTotalIds: string[];
  totalCatalogCount: number;
}

export function Navbar({ watchedTotalIds, totalCatalogCount }: NavbarProps) {
  const theme = useWatchStore((s) => s.theme);
  const toggleTheme = useWatchStore((s) => s.toggleTheme);
  const progressById = useWatchStore((s) => s.progressById);
  const { scrollTo } = useSmoothScroll();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = !mounted || theme === "dark-cosmic";
  const watchedCount = mounted
    ? watchedTotalIds.filter((id) => progressById[id]?.watched).length
    : 0;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 h-[4.5vh] sm:h-[6vh] min-h-[44px] flex items-center border-b px-4 sm:px-8 ${
        isDark
          ? "bg-black/82 border-white/10 text-white"
          : "bg-white/92 border-slate-900/10 text-slate-900 shadow-[0_1px_12px_rgba(15,23,42,0.06)]"
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto w-full max-w-7xl flex items-center justify-between gap-4"
      >
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("#hero", 0);
          }}
          className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm pr-2"
        >
          <span
            className={`font-display text-lg sm:text-xl uppercase tracking-wide ${
              isDark ? "text-white" : "text-slate-950"
            }`}
          >
            Multiverse
          </span>
          <span className="font-serif-italic text-xl sm:text-2xl text-[var(--accent)]">
            Timeline
          </span>
        </a>

        <div
          className={`hidden md:flex items-center gap-8 text-[15px] font-medium ${
            isDark ? "text-white/80" : "text-slate-600"
          }`}
        >
          <button
            type="button"
            onClick={() => scrollTo("#sacred-timeline", -72)}
            className={`transition-colors cursor-pointer ${
              isDark ? "hover:text-white" : "hover:text-slate-950"
            }`}
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => scrollTo("#road-to-doomsday", -72)}
            className={`transition-colors cursor-pointer ${
              isDark ? "hover:text-white" : "hover:text-slate-950"
            }`}
          >
            Secret Wars
          </button>
          <button
            type="button"
            onClick={() => scrollTo("#fan-extras", -72)}
            className={`transition-colors cursor-pointer ${
              isDark ? "hover:text-white" : "hover:text-slate-950"
            }`}
          >
            Extras
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => scrollTo("#my-ratings", -72)}
            title={`${watchedTotalIds.length} MCU · ${totalCatalogCount} total`}
            className={`font-mono text-[13px] font-medium hover:text-[var(--accent)] transition-colors tabular-nums cursor-pointer ${
              isDark ? "text-white/90" : "text-slate-800"
            }`}
          >
            {watchedCount}/{watchedTotalIds.length}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? "Bright Glow" : "Dark Cosmic"} theme`}
            className={`relative flex items-center rounded-full border p-0.5 text-xs transition-colors hover:border-[var(--accent)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isDark
                ? "border-white/15 bg-white/5 text-white"
                : "border-slate-900/15 bg-slate-900/[0.06] text-slate-800"
            }`}
          >
            <span className="relative grid h-5 w-10 grid-cols-2 items-center rounded-full p-0.5">
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute h-4 w-4 rounded-full bg-[var(--accent)]"
                style={{
                  left: isDark ? "2px" : "calc(100% - 18px)",
                }}
              />
              <span className="relative z-10 grid place-items-center">
                <Moon
                  className={`h-3 w-3 ${
                    isDark
                      ? "text-white"
                      : "text-slate-500"
                  }`}
                />
              </span>
              <span className="relative z-10 grid place-items-center">
                <Sun
                  className={`h-3 w-3 ${
                    !isDark
                      ? "text-white"
                      : "text-white/50"
                  }`}
                />
              </span>
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}
