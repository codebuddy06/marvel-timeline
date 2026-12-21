export type McuFormat = "movie" | "series" | "special" | "animated" | "short";

export interface PosterMeta {
  bgFrom: string;
  bgTo: string;
  accent: string;
  motif: string;
}

export interface McuEntry {
  id: string;
  tmdbId: number | null;
  mediaType: "movie" | "tv";
  title: string;
  type: McuFormat;
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  saga: "Infinity Saga" | "Multiverse Saga" | "X-Men Universe";
  releaseDate: string;
  chronologicalIndex: number;
  inUniverseYear: string;
  runtimeMin: number;
  episodes?: number;
  platform: "Cinemas" | "Disney+";
  watchPriority: "essential" | "recommended" | "optional";
  prerequisites: string[];
  hasMidCredits: boolean;
  hasPostCredits: boolean;
  characters: string[];
  isLegacy?: boolean;
  isXMen?: boolean;
  spoilerFreeBlurb: string;
  whyWatch: string;
  posterMeta: PosterMeta;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
}

export interface EnrichedMcuTitle extends McuEntry {
  year: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  tmdbOverview: string | null;
  tagline: string | null;
  cast: CastMember[];
  isReleased: boolean;
}

export const CHARACTER_PATHS = [
  { id: "all", label: "All Heroes" },
  { id: "iron-man", label: "Iron Man" },
  { id: "hulk", label: "Hulk" },
  { id: "captain-america", label: "Captain America" },
  { id: "thor", label: "Thor" },
  { id: "guardians", label: "Guardians" },
  { id: "spider-man", label: "Spider-Man" },
  { id: "wanda-strange", label: "Wanda & Strange" },
  { id: "avengers", label: "Avengers Core" },
] as const;

export type OrderModeKey = "release" | "chronological" | "essential" | "character";

export const ORDER_MODE_DETAILS: Record<
  OrderModeKey,
  { label: string; headline: string; summary: string }
> = {
  release: {
    label: "Release Order",
    headline: "Strict premiere dates · May 2008 → Dec 2027",
    summary:
      "Every film, series, and special ordered strictly by real-world theatrical and Disney+ release dates.",
  },
  chronological: {
    label: "Chronological Timeline",
    headline: "In-universe story sequence · Ancient History → Battleworld",
    summary:
      "Follows events in Sacred Timeline historical order—starting in Ancient Wakanda, 1943 WWII, and 1995 before the Avengers assemble.",
  },
  essential: {
    label: "Essential Story Path",
    headline: "Load-bearing Infinity & Multiverse Saga arcs",
    summary:
      "Focuses strictly on mandatory storyline chapters needed to follow Avengers: Endgame, Doomsday, and Secret Wars.",
  },
  character: {
    label: "Character Spotlight",
    headline: "Hero-by-hero interface · Iron Man → Hulk → Captain America → Thor",
    summary:
      "Scroll through dedicated hero chapters with each character's MCU role, defining milestones, and personal filmography.",
  },
};

export interface ChronologicalEra {
  id: string;
  eraNumber: string;
  label: string;
  years: string;
  description: string;
  minIndex: number;
  maxIndex: number;
}

export const CHRONOLOGICAL_ERAS: ChronologicalEra[] = [
  {
    id: "origins-past",
    eraNumber: "01",
    label: "Pre-Avengers Legends",
    years: "Ancient – 1995",
    description: "Wakanda's early protectors, Project Rebirth in 1943, and the Kree-Skrull war.",
    minIndex: -Infinity,
    maxIndex: 2,
  },
  {
    id: "avengers-dawn",
    eraNumber: "02",
    label: "Heroes Assemble",
    years: "2010 – 2012",
    description: "Tony Stark, Bruce Banner, and Thor emerge before uniting in the Battle of New York.",
    minIndex: 2.01,
    maxIndex: 7,
  },
  {
    id: "age-of-ultron",
    eraNumber: "03",
    label: "Hydra's Fall & Cosmic Outlaws",
    years: "2012 – 2015",
    description: "S.H.I.E.L.D. fractures, the Guardians form in space, and Sokovia births Ultron.",
    minIndex: 7.01,
    maxIndex: 13,
  },
  {
    id: "fracture-snap",
    eraNumber: "04",
    label: "Civil War & The Snap",
    years: "2014 – 2018",
    description: "The Sokovia Accords divide Earth's defenders right as Thanos claims all six Stones.",
    minIndex: 13.01,
    maxIndex: 21,
  },
  {
    id: "blip-multiverse",
    eraNumber: "05",
    label: "Endgame & Timeline Branches",
    years: "2023 – 2025",
    description: "The Time Heist restores life, while Wanda, Loki, and Spider-Man crack open the Multiverse.",
    minIndex: 21.01,
    maxIndex: 39,
  },
  {
    id: "incursion-horizon",
    eraNumber: "06",
    label: "Incursions & Secret Wars",
    years: "2026 – 2027+",
    description: "New Avengers form as Earth-828 arrives and incursions accelerate toward Battleworld.",
    minIndex: 39.01,
    maxIndex: Infinity,
  },
];

export function sortByReleaseDate(a: McuEntry, b: McuEntry): number {
  const aTba = !a.releaseDate || a.releaseDate === "TBA";
  const bTba = !b.releaseDate || b.releaseDate === "TBA";
  if (aTba && bTba) return a.chronologicalIndex - b.chronologicalIndex;
  if (aTba) return 1;
  if (bTba) return -1;
  return a.releaseDate.localeCompare(b.releaseDate);
}
