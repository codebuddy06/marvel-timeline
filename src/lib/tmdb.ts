import { cacheLife } from "next/cache";
import rawCatalog from "../../data/mcu.json";
import type { CastMember, EnrichedMcuTitle, McuEntry } from "@/lib/mcu";

const TMDB_IMG_BASE = "https://image.tmdb.org/t/p";

interface TmdbDetailResponse {
  title?: string;
  name?: string;
  overview?: string;
  tagline?: string;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  number_of_episodes?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  images?: {
    logos?: Array<{
      file_path: string;
      iso_639_1: string | null;
      width: number;
    }>;
  };
  credits?: {
    cast?: Array<{
      id: number;
      name: string;
      character: string;
      profile_path: string | null;
    }>;
  };
}

async function fetchTmdbDetail(
  mediaType: "movie" | "tv",
  tmdbId: number
): Promise<TmdbDetailResponse | null> {
  const token = process.env.TMDB_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!token && !apiKey) return null;

  const url = new URL(`https://api.themoviedb.org/3/${mediaType}/${tmdbId}`);
  url.searchParams.set("append_to_response", "credits,images");
  url.searchParams.set("include_image_language", "en,null");
  if (!token && apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(2500),
        headers: {
          accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        if (attempt === 1) return null;
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      return (await res.json()) as TmdbDetailResponse;
    } catch (err) {
      // Do not burn 50s cache budget retrying dead network timeouts
      if (err instanceof Error && err.name === "TimeoutError") return null;
      if (attempt === 1) return null;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  return null;
}

function enrichEntry(
  entry: McuEntry,
  detail: TmdbDetailResponse | null,
  todayIso: string
): EnrichedMcuTitle {
  const liveDate =
    detail?.release_date || detail?.first_air_date || entry.releaseDate || "TBA";
  const year =
    liveDate !== "TBA" && /^\d{4}/.test(liveDate) ? liveDate.slice(0, 4) : "TBA";

  const liveRuntime =
    entry.type === "movie" || entry.type === "special"
      ? detail?.runtime && detail.runtime > 0
        ? detail.runtime
        : entry.runtimeMin
      : entry.runtimeMin;

  const cast: CastMember[] = (detail?.credits?.cast ?? [])
    .slice(0, 6)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profileUrl: c.profile_path
        ? `${TMDB_IMG_BASE}/w185${c.profile_path}`
        : null,
    }));

  const bestLogo =
    detail?.images?.logos?.find((l) => l.iso_639_1 === "en") ??
    detail?.images?.logos?.[0];

  return {
    ...entry,
    title: detail?.title || detail?.name || entry.title,
    releaseDate: liveDate,
    year,
    runtimeMin: liveRuntime,
    episodes: detail?.number_of_episodes ?? entry.episodes,
    posterUrl: detail?.poster_path
      ? `${TMDB_IMG_BASE}/w500${detail.poster_path}`
      : null,
    backdropUrl: detail?.backdrop_path
      ? `${TMDB_IMG_BASE}/w1280${detail.backdrop_path}`
      : null,
    logoUrl: bestLogo?.file_path
      ? `${TMDB_IMG_BASE}/w500${bestLogo.file_path}`
      : null,
    tmdbOverview: detail?.overview || null,
    tagline: detail?.tagline || null,
    cast,
    isReleased: liveDate !== "TBA" && liveDate <= todayIso,
  };
}

export async function getEnrichedMcuCatalog(): Promise<EnrichedMcuTitle[]> {
  "use cache";
  cacheLife("hours");

  const entries = rawCatalog as McuEntry[];
  const todayIso = new Date().toISOString().slice(0, 10);
  const enriched: EnrichedMcuTitle[] = [];

  let tmdbReachable = true;

  for (let i = 0; i < entries.length; i += 15) {
    const batch = entries.slice(i, i + 15);
    const details = tmdbReachable
      ? await Promise.all(
          batch.map((item) =>
            item.tmdbId
              ? fetchTmdbDetail(item.mediaType, item.tmdbId)
              : Promise.resolve(null)
          )
        )
      : batch.map(() => null);

    // If the entire first batch failed (e.g., TMDB API unreachable locally), fall back immediately
    if (i === 0 && details.every((d) => d === null)) {
      tmdbReachable = false;
    }

    batch.forEach((entry, idx) => {
      enriched.push(enrichEntry(entry, details[idx], todayIso));
    });
  }

  return enriched;
}
