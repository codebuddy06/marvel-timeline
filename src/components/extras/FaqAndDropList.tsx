"use client";

import { useState } from "react";
import { ChevronDown, MailCheck } from "lucide-react";

const FAQS = [
  {
    num: "01",
    q: "Which order should I watch?",
    a: "For your first watch, use Release Order so post-credits stingers and character reveals land as intended. For a rewatch or lore deep-dive, switch to Chronological Order or pick a Character Path.",
  },
  {
    num: "02",
    q: "Do I need the Disney+ shows?",
    a: "Only a few are load-bearing for the Multiverse Saga—especially WandaVision and Loki. Everything else is labeled Recommended or Optional so you know what is safe to skip.",
  },
  {
    num: "03",
    q: "What can I skip to catch up for Secret Wars?",
    a: "Switch the Watch Order to Essential Path or use the Road to Avengers: Secret Wars Catch-Up Planner above and set Scope to Essential Only—it filters out side stories and builds a day-by-day schedule including Doomsday.",
  },
  {
    num: "04",
    q: "Are Agents of S.H.I.E.L.D. and Netflix Defenders required?",
    a: "They live in the collapsed Legacy / Optional group at the bottom of the timeline. Watching Daredevil helps before Daredevil: Born Again, but none are mandatory for the main film saga.",
  },
];

export function FaqAndDropList() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <section
      id="faq-section"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-10 py-20 border-t border-[var(--border)] grid grid-cols-1 lg:grid-cols-12 gap-12"
    >
      {/* Numbered FAQ Accordion */}
      <div className="lg:col-span-7 space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Viewer Guide
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-5xl uppercase text-[var(--text)]">
            Frequently Asked
          </h2>
        </div>

        <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.num} className="py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[var(--accent)]">
                      {item.num}
                    </span>
                    <span className="text-sm sm:text-base font-medium text-[var(--text)]">
                      {item.q}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--muted)] transition-transform duration-300 shrink-0 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 pl-7 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Drop List Newsletter Stub */}
      <div className="lg:col-span-5">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--holo-text)]">
            Release Alerts (Stub)
          </p>
          <h3 className="font-display text-3xl uppercase text-[var(--text)]">
            Join the Drop List
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
            Get notified when Phase 6 release dates shift on TMDB or when
            Avengers: Secret Wars tickets open.
          </p>

          {subscribed ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-[var(--watched-text)]">
              <MailCheck className="h-4 w-4 shrink-0" />
              <span>Added to local drop list preview!</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="peter.parker@queens.nyc"
                aria-label="Email for release alerts"
                className="flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-[var(--text)] px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[var(--bg)] hover:opacity-90 cursor-pointer"
              >
                Notify Me
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
