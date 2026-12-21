"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Calendar, Check, Download, Film, ListChecks, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { useWatchStore } from "@/store/useWatchStore";

const emptySubscribe = () => () => {};

type PlannerTier = "essential" | "recommended" | "all";
type PaceKind = "hoursPerDay" | "titlesPerWeek";

interface ScheduleDay {
  dateIso: string;
  items: EnrichedMcuTitle[];
  totalMin: number;
}

function toLocalDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatIcsDate(dateIso: string): string {
  return dateIso.replace(/-/g, "");
}

function buildIcsFile(schedule: ScheduleDay[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Multiverse Timeline//Road to Doomsday//EN",
    "CALSCALE:GREGORIAN",
  ];

  schedule.forEach((day, idx) => {
    const start = formatIcsDate(day.dateIso);
    const summary = day.items.map((i) => i.title).join(" + ");
    lines.push(
      "BEGIN:VEVENT",
      `UID:doomsday-catchup-${start}-${idx}@multiverse-timeline`,
      `DTSTART;VALUE=DATE:${start}`,
      `SUMMARY:MCU Watch: ${summary}`,
      `DESCRIPTION:Multiverse Timeline Catch-Up (${Math.round(day.totalMin)} min)`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function DoomsdayPlanner({
  catalog,
  onSelectTitle,
}: {
  catalog: EnrichedMcuTitle[];
  onSelectTitle: (title: EnrichedMcuTitle) => void;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const progressById = useWatchStore((s) => s.progressById);
  const toggleWatched = useWatchStore((s) => s.toggleWatched);

  const doomsdayEntry = useMemo(
    () => catalog.find((t) => t.id === "avengers-doomsday") ?? null,
    [catalog]
  );
  const secretWarsEntry = useMemo(
    () => catalog.find((t) => t.id === "avengers-secret-wars") ?? null,
    [catalog]
  );

  const doomsdayDate =
    doomsdayEntry && doomsdayEntry.releaseDate !== "TBA"
      ? doomsdayEntry.releaseDate
      : "2026-12-18";
  const secretWarsDate =
    secretWarsEntry && secretWarsEntry.releaseDate !== "TBA"
      ? secretWarsEntry.releaseDate
      : "2027-12-15";

  const isDoomsdayOut = useMemo(() => {
    const now = new Date();
    const todayLocal = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const releaseLocal = new Date(`${doomsdayDate}T00:00:00`);
    return !Number.isNaN(releaseLocal.getTime()) && todayLocal >= releaseLocal;
  }, [doomsdayDate]);

  const countdownTargetTitle = isDoomsdayOut
    ? secretWarsEntry ?? doomsdayEntry
    : doomsdayEntry;
  const countdownDate = isDoomsdayOut ? secretWarsDate : doomsdayDate;

  const [targetDate, setTargetDate] = useState(countdownDate);
  const [paceKind, setPaceKind] = useState<PaceKind>("hoursPerDay");
  const [paceValue, setPaceValue] = useState(2.5);
  const [tier, setTier] = useState<PlannerTier>("essential");
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    if (!plannerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPlannerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [plannerOpen]);

  useEffect(() => {
    const targetMs = new Date(`${countdownDate}T00:00:00`).getTime();
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setCountdown({ d, h, m, s });
    };
    const raf = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [countdownDate]);

  const preEventTitles = useMemo(() => {
    return catalog.filter(
      (t) =>
        !t.isLegacy &&
        !t.isXMen &&
        t.id !== "avengers-secret-wars" &&
        (isDoomsdayOut || t.id !== "avengers-doomsday")
    );
  }, [catalog, isDoomsdayOut]);

  const phase6Stats = useMemo(() => {
    const p6 = catalog.filter((t) => !t.isLegacy && !t.isXMen && t.phase === 6);
    const watchedP6 = mounted
      ? p6.filter((t) => progressById[t.id]?.watched).length
      : 0;
    return { total: p6.length, watched: watchedP6 };
  }, [catalog, mounted, progressById]);

  const isDoomsdayWatched = Boolean(
    mounted && doomsdayEntry && progressById[doomsdayEntry.id]?.watched
  );

  const tierHours = useMemo(() => {
    const calc = (priority: "essential" | "recommended" | "optional") => {
      const list = preEventTitles.filter((t) => t.watchPriority === priority);
      const remainingMin = list
        .filter((t) => !(mounted && progressById[t.id]?.watched))
        .reduce((sum, t) => sum + t.runtimeMin, 0);
      return {
        count: list.length,
        remainingCount: list.filter(
          (t) => !(mounted && progressById[t.id]?.watched)
        ).length,
        hours: Math.round(remainingMin / 60),
      };
    };
    return {
      essential: calc("essential"),
      recommended: calc("recommended"),
      optional: calc("optional"),
    };
  }, [preEventTitles, mounted, progressById]);

  const queue = useMemo(() => {
    return preEventTitles.filter((t) => {
      const isWatched = mounted && Boolean(progressById[t.id]?.watched);
      if (isWatched) return false;
      if (tier === "essential") return t.watchPriority === "essential";
      if (tier === "recommended") {
        return (
          t.watchPriority === "essential" || t.watchPriority === "recommended"
        );
      }
      return true;
    });
  }, [preEventTitles, mounted, progressById, tier]);

  const plan = useMemo(() => {
    const now = new Date();
    const startDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const endDay = new Date(`${targetDate}T00:00:00`);
    const availableDays = Math.max(
      1,
      Math.ceil((endDay.getTime() - startDay.getTime()) / 86_400_000)
    );

    const schedule: ScheduleDay[] = [];
    if (queue.length === 0) {
      return { availableDays, schedule, feasible: true, totalHours: 0 };
    }

    const totalMin = queue.reduce((sum, t) => sum + (t.runtimeMin || 120), 0);

    if (paceKind === "hoursPerDay") {
      const dailyBudgetMin = Math.max(30, paceValue * 60);
      let dayOffset = 0;
      let currentItems: EnrichedMcuTitle[] = [];
      let currentMin = 0;

      for (const item of queue) {
        const dur = item.runtimeMin || 120;
        if (currentItems.length > 0 && currentMin + dur > dailyBudgetMin) {
          const d = new Date(startDay);
          d.setDate(d.getDate() + dayOffset);
          schedule.push({
            dateIso: toLocalDateIso(d),
            items: currentItems,
            totalMin: currentMin,
          });
          dayOffset++;
          currentItems = [];
          currentMin = 0;
        }
        currentItems.push(item);
        currentMin += dur;
      }
      if (currentItems.length > 0) {
        const d = new Date(startDay);
        d.setDate(d.getDate() + dayOffset);
        schedule.push({
          dateIso: toLocalDateIso(d),
          items: currentItems,
          totalMin: currentMin,
        });
      }
    } else {
      const perWeek = Math.max(1, Math.round(paceValue));
      const dayStep = Math.max(1, Math.floor(7 / perWeek));
      queue.forEach((item, idx) => {
        const d = new Date(startDay);
        d.setDate(d.getDate() + idx * dayStep);
        schedule.push({
          dateIso: toLocalDateIso(d),
          items: [item],
          totalMin: item.runtimeMin || 120,
        });
      });
    }

    const lastDay = schedule[schedule.length - 1];
    const lastMs = lastDay ? new Date(`${lastDay.dateIso}T00:00:00`).getTime() : 0;
    const feasible = lastMs <= endDay.getTime();

    return {
      availableDays,
      schedule,
      feasible,
      totalHours: Math.round(totalMin / 60),
    };
  }, [queue, targetDate, paceKind, paceValue]);

  const handleDownloadIcs = () => {
    if (plan.schedule.length === 0) return;
    const content = buildIcsFile(plan.schedule);
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "road-to-doomsday-schedule.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="road-to-doomsday"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 py-20 border-t border-[var(--border)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
            {isDoomsdayOut && (
              <span className="h-2 w-2 rounded-full bg-[var(--watched-text)] animate-pulse" />
            )}
            <span>
              {isDoomsdayOut
                ? `Now in Cinemas: Doomsday · Secret Wars ${countdownDate}`
                : `Phase 6 Event · ${countdownDate}`}
            </span>
          </p>
          <h2 className="mt-1 font-display text-4xl sm:text-6xl uppercase text-[var(--text)]">
            {isDoomsdayOut
              ? "Road to Avengers: Secret Wars"
              : "Road to Avengers: Doomsday"}
          </h2>
          {isDoomsdayOut && (
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              Avengers: Doomsday has arrived. Mark it watched or catch up on
              missed chapters before the Multiverse Saga finale.
            </p>
          )}
        </div>

        {/* Live Countdown */}
        <div className="flex flex-col lg:items-end gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            {isDoomsdayOut
              ? "Countdown to Avengers: Secret Wars"
              : "Countdown to Avengers: Doomsday"}
          </span>
          <button
            type="button"
            onClick={() =>
              countdownTargetTitle && onSelectTitle(countdownTargetTitle)
            }
            title={`Inspect ${countdownTargetTitle?.title ?? "Upcoming Event"}`}
            className="grid grid-cols-4 gap-2 sm:gap-3 text-left cursor-pointer group"
          >
            {[
              { label: "Days", val: countdown.d },
              { label: "Hrs", val: countdown.h },
              { label: "Min", val: countdown.m },
              { label: "Sec", val: countdown.s },
            ].map((unit) => (
              <div
                key={unit.label}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-center min-w-[64px] group-hover:border-[var(--accent)] transition-colors"
              >
                <p className="font-display text-2xl sm:text-3xl text-[var(--text)] tabular-nums">
                  {String(unit.val).padStart(2, "0")}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-widest text-[var(--muted)]">
                  {unit.label}
                </p>
              </div>
            ))}
          </button>
        </div>
      </div>

      {/* Now Playing Spotlight Strip once Doomsday is Released */}
      {isDoomsdayOut && doomsdayEntry && (
        <div className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--card-solid)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.14)]">
          <div className="flex items-center gap-4">
            {doomsdayEntry.posterUrl && (
              <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-[6px] border border-[var(--border)] bg-[#141720]">
                <Image
                  src={doomsdayEntry.posterUrl}
                  alt={`${doomsdayEntry.title} poster`}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-600/35 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--watched-text)]">
                  <Film className="h-3 w-3" />
                  In Theatres Now
                </span>
                <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                  Released {doomsdayEntry.releaseDate} · Phase 6 ({phase6Stats.watched}/{phase6Stats.total} watched)
                </span>
              </div>
              <h3 className="font-display text-2xl uppercase text-[var(--text)]">
                {doomsdayEntry.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] line-clamp-1">
                {doomsdayEntry.spoilerFreeBlurb}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleWatched(doomsdayEntry.id)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                isDoomsdayWatched
                  ? "border-emerald-500/45 bg-emerald-500/15 text-[var(--watched-text)]"
                  : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--accent)]"
              }`}
            >
              <Check className="h-4 w-4" />
              <span>{isDoomsdayWatched ? "Watched" : "Mark Watched"}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTitle(doomsdayEntry)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Rate &amp; Details</span>
            </button>
          </div>
        </div>
      )}

      {/* Tier Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          {
            key: "essential" as const,
            scope: "essential" as PlannerTier,
            label: "Essential Path",
            data: tierHours.essential,
            desc: isDoomsdayOut
              ? "Must-watch films & series before Secret Wars"
              : "Must-watch films & series for Doomsday",
          },
          {
            key: "recommended" as const,
            scope: "recommended" as PlannerTier,
            label: "Recommended",
            data: tierHours.recommended,
            desc: "Key character introductions & payoffs",
          },
          {
            key: "optional" as const,
            scope: "all" as PlannerTier,
            label: "Optional / Deep Lore",
            data: tierHours.optional,
            desc: "Animated worlds, specials & side arcs",
          },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setTier(card.scope);
              setPlannerOpen(true);
            }}
            className={`rounded-2xl border p-5 space-y-2 text-left transition-colors cursor-pointer ${
              tier === card.scope
                ? "border-[var(--accent)] bg-[var(--surface-elevated)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
              <span className="text-[var(--accent)]">{card.label}</span>
              <span className="text-[var(--muted)]">
                {card.data.remainingCount}/{card.data.count} left
              </span>
            </div>
            <p className="font-display text-3xl text-[var(--text)]">
              {card.data.hours} hrs left
            </p>
            <p className="text-xs text-[var(--muted)]">{card.desc}</p>
          </button>
        ))}
      </div>

      {/* Compact Trigger to Open Catch-Up Planner Box */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setPlannerOpen(true)}
          className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <ListChecks className="h-4 w-4 text-[var(--accent)]" />
          <span>Open Catch-Up Schedule &amp; List</span>
        </button>
      </div>

      {/* Catch-Up Planner Modal Box */}
      <AnimatePresence>
        {plannerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label="Catch-Up Planner"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-6"
            onClick={() => setPlannerOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl uppercase text-[var(--text)]">
                    Catch-Up Planner
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--muted)]">
                    Automatically skips titles you&apos;ve marked watched ·{" "}
                    {queue.length} titles (~{plan.totalHours}h)
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={plan.schedule.length === 0}
                    onClick={handleDownloadIcs}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 font-mono text-xs uppercase tracking-wider text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export .ics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlannerOpen(false)}
                    aria-label="Close Catch-Up Planner"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Planner Body */}
              <div className="overflow-y-auto p-6 space-y-6">
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="space-y-1.5 text-xs">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Target Date
                    </span>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text)]"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Pace Mode
                    </span>
                    <select
                      value={paceKind}
                      onChange={(e) => setPaceKind(e.target.value as PaceKind)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text)]"
                    >
                      <option value="hoursPerDay">Hours per day</option>
                      <option value="titlesPerWeek">Titles per week</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      {paceKind === "hoursPerDay"
                        ? "Hours / Day"
                        : "Titles / Week"}
                    </span>
                    <input
                      type="number"
                      min={0.5}
                      max={24}
                      step={0.5}
                      value={paceValue}
                      onChange={(e) => setPaceValue(Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text)]"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Scope
                    </span>
                    <select
                      value={tier}
                      onChange={(e) => setTier(e.target.value as PlannerTier)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text)]"
                    >
                      <option value="essential">Essential Only</option>
                      <option value="recommended">Essential + Recommended</option>
                      <option value="all">Everything Unwatched</option>
                    </select>
                  </label>
                </div>

                {/* Day-by-Day List */}
                {plan.schedule.length === 0 ? (
                  <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-5 py-6 text-center text-sm text-[var(--muted)]">
                    You are 100% caught up for this scope!
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]/60">
                    {plan.schedule.map((day) => (
                      <div
                        key={day.dateIso}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                          <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>{day.dateIso}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {day.items.map((item) => (
                            <span
                              key={item.id}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setPlannerOpen(false);
                                  onSelectTitle(item);
                                }}
                                className="font-medium text-[var(--text)] hover:text-[var(--accent)] cursor-pointer"
                              >
                                {item.title}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWatched(item.id)}
                                aria-label={`Mark ${item.title} watched`}
                                className="text-[var(--muted)] hover:text-[var(--watched-text)] cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>

                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {Math.round(day.totalMin)} min
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
