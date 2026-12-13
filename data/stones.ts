import type { EnrichedMcuTitle } from "@/lib/mcu";
import type { TitleUserProgress } from "@/store/useWatchStore";

export type StoneId =
  | "space"
  | "mind"
  | "reality"
  | "power"
  | "time"
  | "soul";

export type StoneStatus = "locked" | "progress" | "unlocked";

export interface StoneDefinition {
  id: StoneId;
  name: string;
  colour: string;
  container: string;
  keyAppearance: {
    title: string;
    year: string;
  };
  unlockText: string;
}

export interface StoneState {
  status: StoneStatus;
  current: number;
  target: number;
  unlockedAt?: string;
  countingTitleIds: string[];
}

export const STONES_DATA: StoneDefinition[] = [
  {
    id: "space",
    name: "Space Stone",
    colour: "#3b82f6",
    container: "the Tesseract",
    keyAppearance: {
      title: "Captain America: The First Avenger",
      year: "2011",
    },
    unlockText: "Finish Phase 1",
  },
  {
    id: "mind",
    name: "Mind Stone",
    colour: "#facc15",
    container: "Loki's Sceptre",
    keyAppearance: {
      title: "The Avengers",
      year: "2012",
    },
    unlockText: "Rate 5+ Titles",
  },
  {
    id: "reality",
    name: "Reality Stone",
    colour: "#ef4444",
    container: "the Aether",
    keyAppearance: {
      title: "Thor: The Dark World",
      year: "2013",
    },
    unlockText: "Watch 3+ Post-Credits",
  },
  {
    id: "power",
    name: "Power Stone",
    colour: "#a855f7",
    container: "the Orb",
    keyAppearance: {
      title: "Guardians of the Galaxy",
      year: "2014",
    },
    unlockText: "Finish Infinity Saga",
  },
  {
    id: "time",
    name: "Time Stone",
    colour: "#22c55e",
    container: "the Eye of Agamotto",
    keyAppearance: {
      title: "Doctor Strange",
      year: "2016",
    },
    unlockText: "Watch 15+ Titles",
  },
  {
    id: "soul",
    name: "Soul Stone",
    colour: "#f97316",
    container: "Vormir",
    keyAppearance: {
      title: "Avengers: Infinity War",
      year: "2018",
    },
    unlockText: "Log 1+ Rewatch",
  },
];

export function resolveStoneKeyAppearance(
  stone: StoneDefinition,
  catalog: EnrichedMcuTitle[]
): EnrichedMcuTitle | null {
  const targetTitle = stone.keyAppearance.title.toLowerCase();
  return (
    catalog.find(
      (t) =>
        t.title.toLowerCase() === targetTitle &&
        (t.year === stone.keyAppearance.year ||
          t.releaseDate.startsWith(stone.keyAppearance.year))
    ) ?? null
  );
}

export function getStoneState(
  id: StoneId,
  catalog: EnrichedMcuTitle[],
  progressById: Record<string, TitleUserProgress>
): StoneState {
  const mainTitles = catalog.filter((t) => !t.isLegacy && !t.isXMen);
  const mainIdsSet = new Set(mainTitles.map((t) => t.id));
  const progressEntries = Object.entries(progressById);

  const latestDateFor = (ids: string[]): string | undefined => {
    const dates = ids
      .map((tid) => progressById[tid]?.lastWatchedAt)
      .filter((d): d is string => Boolean(d))
      .sort();
    return dates[dates.length - 1];
  };

  if (id === "space") {
    const phase1Ids = mainTitles.filter((t) => t.phase === 1).map((t) => t.id);
    const watchedPhase1 = phase1Ids.filter((tid) => progressById[tid]?.watched);
    const target = phase1Ids.length;
    const current = watchedPhase1.length;
    const unlocked = target > 0 && current >= target;
    return {
      status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
      current,
      target,
      unlockedAt: unlocked ? latestDateFor(watchedPhase1) : undefined,
      countingTitleIds: phase1Ids,
    };
  }

  if (id === "mind") {
    const ratedIds = progressEntries
      .filter(([, p]) => p.rating !== null)
      .map(([tid]) => tid);
    const target = 5;
    const current = Math.min(target, ratedIds.length);
    const unlocked = ratedIds.length >= target;
    return {
      status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
      current,
      target,
      unlockedAt: unlocked ? latestDateFor(ratedIds) : undefined,
      countingTitleIds: ratedIds.filter((tid) => mainIdsSet.has(tid)),
    };
  }

  if (id === "reality") {
    const creditsIds = progressEntries
      .filter(([, p]) => p.midCreditsSeen || p.postCreditsSeen)
      .map(([tid]) => tid);
    const target = 3;
    const current = Math.min(target, creditsIds.length);
    const unlocked = creditsIds.length >= target;
    return {
      status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
      current,
      target,
      unlockedAt: unlocked ? latestDateFor(creditsIds) : undefined,
      countingTitleIds: creditsIds.filter((tid) => mainIdsSet.has(tid)),
    };
  }

  if (id === "power") {
    const saga1Ids = mainTitles
      .filter((t) => t.saga === "Infinity Saga")
      .map((t) => t.id);
    const watchedSaga1 = saga1Ids.filter((tid) => progressById[tid]?.watched);
    const target = saga1Ids.length;
    const current = watchedSaga1.length;
    const unlocked = target > 0 && current >= target;
    return {
      status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
      current,
      target,
      unlockedAt: unlocked ? latestDateFor(watchedSaga1) : undefined,
      countingTitleIds: saga1Ids,
    };
  }

  if (id === "time") {
    const watchedIds = progressEntries
      .filter(([, p]) => p.watched)
      .map(([tid]) => tid);
    const target = 15;
    const current = Math.min(target, watchedIds.length);
    const unlocked = watchedIds.length >= target;
    return {
      status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
      current,
      target,
      unlockedAt: unlocked ? latestDateFor(watchedIds) : undefined,
      countingTitleIds: watchedIds.filter((tid) => mainIdsSet.has(tid)),
    };
  }

  // soul
  const rewatchIds = progressEntries
    .filter(([, p]) => p.rewatchCount >= 1)
    .map(([tid]) => tid);
  const totalRewatches = progressEntries.reduce(
    (acc, [, p]) => acc + p.rewatchCount,
    0
  );
  const target = 1;
  const current = Math.min(target, totalRewatches);
  const unlocked = totalRewatches >= target;
  return {
    status: unlocked ? "unlocked" : current > 0 ? "progress" : "locked",
    current,
    target,
    unlockedAt: unlocked ? latestDateFor(rewatchIds) : undefined,
    countingTitleIds: rewatchIds.filter((tid) => mainIdsSet.has(tid)),
  };
}
