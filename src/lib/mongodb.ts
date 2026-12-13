import { MongoClient, type Db } from "mongodb";
import type { EnrichedMcuTitle } from "@/lib/mcu";

const uri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/multiverse_timeline";
const dbName = process.env.MONGODB_DB || "multiverse_timeline";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getClientPromise(): Promise<MongoClient> {
  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 2500,
    });
    globalThis._mongoClientPromise = client.connect().catch((err) => {
      globalThis._mongoClientPromise = undefined;
      throw err;
    });
  }
  return globalThis._mongoClientPromise;
}

export async function getDatabase(): Promise<Db | null> {
  try {
    const client = await getClientPromise();
    return client.db(dbName);
  } catch {
    return null;
  }
}

export async function syncMoviesToMongo(
  catalog: EnrichedMcuTitle[]
): Promise<{ ok: boolean; upserted: number }> {
  const db = await getDatabase();
  if (!db) return { ok: false, upserted: 0 };

  try {
    const col = db.collection("movies");
    await col.createIndex({ id: 1 }, { unique: true });

    const ops = catalog.map((item) => ({
      updateOne: {
        filter: { id: item.id },
        update: {
          $set: {
            ...item,
            updatedAt: new Date(),
          },
        },
        upsert: true,
      },
    }));

    if (ops.length > 0) {
      await col.bulkWrite(ops, { ordered: false });
    }
    return { ok: true, upserted: ops.length };
  } catch {
    return { ok: false, upserted: 0 };
  }
}
