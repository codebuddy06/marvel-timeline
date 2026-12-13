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
  { id: "all", label: "All Paths" },
  { id: "iron-man", label: "Iron Man" },
  { id: "captain-america", label: "Captain America" },
  { id: "thor", label: "Thor" },
  { id: "spider-man", label: "Spider-Man" },
  { id: "guardians", label: "Guardians" },
  { id: "wanda-strange", label: "Wanda & Strange" },
  { id: "avengers", label: "Avengers Core" },
] as const;
