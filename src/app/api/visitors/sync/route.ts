import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";

interface VisitorSyncBody {
  visitorId: string;
  theme?: string;
  orderMode?: string;
  progressById?: Record<string, { watched?: boolean; rating?: number | null }>;
  unlockedStones?: string[];
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VisitorSyncBody;
    if (!body?.visitorId) {
      return NextResponse.json({ ok: false, error: "Missing visitorId" }, { status: 400 });
    }

    const db = await getDatabase();
    if (!db) {
      return NextResponse.json(
        { ok: false, error: "MongoDB unavailable" },
        { status: 503 }
      );
    }

    const visitors = db.collection("visitors");
    await visitors.createIndex({ visitorId: 1 }, { unique: true });

    const progressEntries = Object.entries(body.progressById ?? {});
    const watchedIds = progressEntries
      .filter(([, p]) => Boolean(p?.watched))
      .map(([id]) => id);
    const ratingsCount = progressEntries.filter(
      ([, p]) => p?.rating !== null && p?.rating !== undefined
    ).length;

    const now = new Date();
    const userAgent = req.headers.get("user-agent") || "unknown";

    await visitors.updateOne(
      { visitorId: body.visitorId },
      {
        $setOnInsert: {
          visitorId: body.visitorId,
          firstSeenAt: now,
        },
        $set: {
          lastSeenAt: now,
          userAgent,
          theme: body.theme ?? "dark-cosmic",
          orderMode: body.orderMode ?? "release",
          watchedCount: watchedIds.length,
          watchedIds,
          ratingsCount,
          unlockedStones: body.unlockedStones ?? [],
          progressById: body.progressById ?? {},
        },
      },
      { upsert: true }
    );

    const totalVisitors = await visitors.countDocuments();
    return NextResponse.json({ ok: true, totalVisitors });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET() {
  const db = await getDatabase();
  if (!db) {
    return NextResponse.json({ ok: false, totalVisitors: 0 }, { status: 503 });
  }
  const visitors = db.collection("visitors");
  const movies = db.collection("movies");
  const [totalVisitors, totalMovies] = await Promise.all([
    visitors.countDocuments(),
    movies.countDocuments(),
  ]);
  return NextResponse.json({ ok: true, totalVisitors, totalMovies });
}
