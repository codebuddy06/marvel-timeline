import { NextResponse } from "next/server";
import { getEnrichedMcuCatalog } from "@/lib/tmdb";
import { syncMoviesToMongo } from "@/lib/mongodb";

export async function POST() {
  const catalog = await getEnrichedMcuCatalog();
  const result = await syncMoviesToMongo(catalog);

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Could not connect to MongoDB at MONGODB_URI. Make sure MongoDB Server is running locally (mongodb://127.0.0.1:27017).",
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    database: process.env.MONGODB_DB || "multiverse_timeline",
    collection: "movies",
    count: result.upserted,
  });
}
