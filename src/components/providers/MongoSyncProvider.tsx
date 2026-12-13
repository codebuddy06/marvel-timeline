"use client";

import { useEffect, useRef } from "react";
import { useWatchStore } from "@/store/useWatchStore";

const VISITOR_STORAGE_KEY = "multiverse-visitor-id";

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "server";
  let id = window.localStorage.getItem(VISITOR_STORAGE_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, id);
  }
  return id;
}

export function MongoSyncProvider() {
  const theme = useWatchStore((s) => s.theme);
  const orderMode = useWatchStore((s) => s.orderMode);
  const progressById = useWatchStore((s) => s.progressById);
  const unlockedStones = useWatchStore((s) => s.unlockedStones);
  const seededRef = useRef(false);

  useEffect(() => {
    if (!seededRef.current) {
      seededRef.current = true;
      fetch("/api/db/seed", { method: "POST" }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const visitorId = getOrCreateVisitorId();
    const timer = window.setTimeout(() => {
      fetch("/api/visitors/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId,
          theme,
          orderMode,
          progressById,
          unlockedStones,
        }),
      }).catch(() => {});
    }, 900);

    return () => window.clearTimeout(timer);
  }, [theme, orderMode, progressById, unlockedStones]);

  return null;
}
