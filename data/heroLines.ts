import type { EnrichedMcuTitle } from "@/lib/mcu";

export type HeroLineWhen = "always" | "pre" | "post";

export type HeroPosterRef =
  | { title: string; year: string }
  | "@nextUnwatched"
  | "@doomsday"
  | "@nextUnreleased";

export interface HeroLineTemplate {
  id: number;
  lines: [string, string, string];
  when: HeroLineWhen;
  poster: HeroPosterRef;
  needs?: ("H" | "N" | "nextTitle" | "nextN")[];
}

export interface ResolvedHeroLine {
  id: number;
  lines: [string, string, string];
  when: HeroLineWhen;
  poster: HeroPosterRef;
  totalChars: number;
}

export interface HeroLineContext {
  N: number | null;
  H: number;
  nextTitle: string | null;
  nextN: number | null;
  isPostDoomsday: boolean;
}

export const HERO_LINES: HeroLineTemplate[] = [
  // ALWAYS (show any time)
  {
    id: 1,
    lines: ["WHATEVER", "it", "TAKES."],
    when: "always",
    poster: { title: "Avengers: Endgame", year: "2019" },
  },
  {
    id: 2,
    lines: ["I CAN DO", "this", "ALL DAY."],
    when: "always",
    poster: { title: "Captain America: The First Avenger", year: "2011" },
  },
  {
    id: 3,
    lines: ["AVENGERS,", "assemble", "YOUR WATCHLIST."],
    when: "always",
    poster: { title: "The Avengers", year: "2012" },
  },
  {
    id: 4,
    lines: ["AND I", "am", "IRON MAN."],
    when: "always",
    poster: { title: "Iron Man", year: "2008" },
  },
  {
    id: 5,
    lines: ["TILL THE END", "of the", "TIMELINE."],
    when: "always",
    poster: { title: "Captain America: The Winter Soldier", year: "2014" },
  },
  {
    id: 6,
    lines: ["IT ALL STARTED", "in a", "CAVE."],
    when: "always",
    poster: { title: "Iron Man", year: "2008" },
  },
  {
    id: 7,
    lines: ["ALWAYS", "stay", "FOR THE POST-CREDITS."],
    when: "always",
    poster: { title: "The Avengers", year: "2012" },
  },
  {
    id: 8,
    lines: ["JUST ONE", "more", "MOVIE."],
    when: "always",
    poster: "@nextUnwatched",
  },
  {
    id: 9,
    lines: ["SPOILER-FREE.", "We", "PROMISE."],
    when: "always",
    poster: { title: "Avengers: Infinity War", year: "2018" },
  },
  {
    id: 10,
    lines: ["THE MULTIVERSE,", "in", "ORDER."],
    when: "always",
    poster: { title: "Doctor Strange in the Multiverse of Madness", year: "2022" },
  },
  {
    id: 11,
    lines: ["PART OF THE", "journey", "IS THE END."],
    when: "always",
    poster: { title: "Avengers: Endgame", year: "2019" },
  },
  {
    id: 12,
    lines: ["BEHIND ON MARVEL?", "Same.", "LET'S FIX THAT."],
    when: "always",
    poster: "@nextUnwatched",
  },
  {
    id: 13,
    lines: ["WHAT IF", "you", "WERE READY?"],
    when: "always",
    poster: { title: "What If...?", year: "2021" },
  },
  {
    id: 14,
    lines: ["{H} HOURS", "of", "MARVEL TO GO."],
    when: "always",
    poster: "@nextUnwatched",
    needs: ["H"],
  },

  // PRE-RELEASE (only while Doomsday is unreleased)
  {
    id: 15,
    lines: ["DOOMSDAY", "arrives", "ALL THE SAME."],
    when: "pre",
    poster: "@doomsday",
  },
  {
    id: 16,
    lines: ["EVERYTHING", "leads", "TO DOOMSDAY."],
    when: "pre",
    poster: "@doomsday",
  },
  {
    id: 17,
    lines: ["{N} DAYS", "until", "DOOMSDAY."],
    when: "pre",
    poster: "@doomsday",
    needs: ["N"],
  },

  // POST-RELEASE (only after Doomsday's release date)
  {
    id: 18,
    lines: ["DOOMSDAY", "is", "HERE."],
    when: "post",
    poster: "@doomsday",
  },
  {
    id: 19,
    lines: ["EVERYTHING", "led", "TO THIS."],
    when: "post",
    poster: "@doomsday",
  },
  {
    id: 20,
    lines: ["NEXT STOP:", "{nextTitle}", "{nextN} DAYS OUT."],
    when: "post",
    poster: "@nextUnreleased",
    needs: ["nextTitle", "nextN"],
  },
];

export function resolveEligibleHeroLines(
  ctx: HeroLineContext
): ResolvedHeroLine[] {
  const result: ResolvedHeroLine[] = [];

  for (const item of HERO_LINES) {
    if (item.when === "pre" && ctx.isPostDoomsday) continue;
    if (item.when === "post" && !ctx.isPostDoomsday) continue;

    if (item.needs?.includes("H") && !(ctx.H > 0)) continue;
    if (item.needs?.includes("N") && !(ctx.N !== null && ctx.N >= 1)) continue;
    if (
      item.needs?.includes("nextTitle") &&
      (!ctx.nextTitle || ctx.nextTitle.trim().length === 0)
    ) {
      continue;
    }
    if (
      item.needs?.includes("nextN") &&
      !(ctx.nextN !== null && ctx.nextN >= 1)
    ) {
      continue;
    }

    const replaceToken = (str: string): string =>
      str
        .replace(/\{H\}/g, String(Math.round(ctx.H)))
        .replace(/\{N\}/g, String(ctx.N ?? ""))
        .replace(/\{nextTitle\}/g, ctx.nextTitle ?? "")
        .replace(/\{nextN\}/g, String(ctx.nextN ?? ""));

    const resolvedLines: [string, string, string] = [
      replaceToken(item.lines[0]),
      replaceToken(item.lines[1]),
      replaceToken(item.lines[2]),
    ];

    const totalChars =
      resolvedLines[0].length + resolvedLines[1].length + resolvedLines[2].length;

    result.push({
      id: item.id,
      lines: resolvedLines,
      when: item.when,
      poster: item.poster,
      totalChars,
    });
  }

  return result;
}

export type HeroPosterBadgeKind = "up-next" | "in-theatres" | null;

export interface ResolvedPosterResult {
  movie: EnrichedMcuTitle;
  badgeKind: HeroPosterBadgeKind;
  badgeText: string | null;
}

const warnedLookups = new Set<string>();

function formatShortMonthDay(isoDate: string): string | null {
  if (!isoDate || isoDate === "TBA") return null;
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function resolveHeroPoster(
  posterRef: HeroPosterRef,
  catalog: EnrichedMcuTitle[],
  nextUnwatched: EnrichedMcuTitle,
  doomsdayTitle: EnrichedMcuTitle | null,
  nextUnreleasedTitle: EnrichedMcuTitle | null,
  isPostDoomsday: boolean
): ResolvedPosterResult {
  if (posterRef === "@nextUnwatched") {
    return {
      movie: nextUnwatched,
      badgeKind: "up-next",
      badgeText: "Up next",
    };
  }

  if (posterRef === "@doomsday") {
    const movie = doomsdayTitle ?? nextUnwatched;
    const monD = !isPostDoomsday ? formatShortMonthDay(movie.releaseDate) : null;
    return {
      movie,
      badgeKind: monD ? "in-theatres" : null,
      badgeText: monD ? `In theatres ${monD}` : null,
    };
  }

  if (posterRef === "@nextUnreleased") {
    const movie = nextUnreleasedTitle ?? nextUnwatched;
    return {
      movie,
      badgeKind: null,
      badgeText: null,
    };
  }

  const targetTitle = posterRef.title.toLowerCase();
  const matched =
    catalog.find(
      (t) =>
        t.title.toLowerCase() === targetTitle &&
        (t.year === posterRef.year || t.releaseDate.startsWith(posterRef.year))
    ) ?? catalog.find((t) => t.title.toLowerCase() === targetTitle);

  if (!matched) {
    const key = `${posterRef.title}:${posterRef.year}`;
    if (!warnedLookups.has(key)) {
      warnedLookups.add(key);
      console.warn(
        `[heroLines] Poster lookup failed for "${posterRef.title}" (${posterRef.year}); falling back to @nextUnwatched.`
      );
    }
    return {
      movie: nextUnwatched,
      badgeKind: "up-next",
      badgeText: "Up next",
    };
  }

  return {
    movie: matched,
    badgeKind: null,
    badgeText: null,
  };
}
