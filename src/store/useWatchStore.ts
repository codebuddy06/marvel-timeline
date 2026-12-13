"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ThemeMode } from "@/lib/phases";

export interface TitleUserProgress {
  watched: boolean;
  watchlist: boolean;
  rating: number | null;
  review: string;
  reviewHasSpoilers: boolean;
  rewatchCount: number;
  lastWatchedAt: string | null;
  midCreditsSeen: boolean;
  postCreditsSeen: boolean;
}

export type OrderMode = "release" | "chronological" | "essential" | "character";

/**
 * Persistence adapter contract designed so v2 can swap localStorage
 * for authenticated Supabase user_progress rows without refactoring UI components.
 */
export interface WatchProgressSyncAdapter {
  kind: "local" | "supabase";
  syncUp?: (state: WatchStoreData) => Promise<void>;
}

export interface WatchStoreData {
  theme: ThemeMode;
  focusMode: boolean;
  soundEnabled: boolean;
  orderMode: OrderMode;
  characterFilter: string;
  progressById: Record<string, TitleUserProgress>;
  unlockedStones: string[];
  snappedIds: string[];
}

interface WatchStoreActions {
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setFocusMode: (focus: boolean) => void;
  toggleSound: () => void;
  setOrderMode: (mode: OrderMode) => void;
  setCharacterFilter: (character: string) => void;
  toggleWatched: (id: string) => void;
  toggleWatchlist: (id: string) => void;
  setRating: (id: string, rating: number | null) => void;
  setReview: (id: string, review: string, hasSpoilers: boolean) => void;
  incrementRewatch: (id: string) => void;
  toggleCreditsSeen: (id: string, kind: "mid" | "post") => void;
  bulkMarkWatched: (ids: string[], watched: boolean) => void;
  setSnappedIds: (ids: string[]) => void;
  unlockStone: (stoneId: string) => void;
}

export type WatchStore = WatchStoreData & WatchStoreActions;

export const defaultTitleProgress = (): TitleUserProgress => ({
  watched: false,
  watchlist: false,
  rating: null,
  review: "",
  reviewHasSpoilers: false,
  rewatchCount: 0,
  lastWatchedAt: null,
  midCreditsSeen: false,
  postCreditsSeen: false,
});

export const useWatchStore = create<WatchStore>()(
  persist(
    (set) => ({
      theme: "dark-cosmic",
      focusMode: false,
      soundEnabled: false,
      orderMode: "release",
      characterFilter: "all",
      progressById: {},
      unlockedStones: [],
      snappedIds: [],

      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === "dark-cosmic" ? "bright-glow" : "dark-cosmic",
        })),
      setFocusMode: (focusMode) => set({ focusMode }),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      setOrderMode: (orderMode) => set({ orderMode }),
      setCharacterFilter: (characterFilter) => set({ characterFilter }),

      toggleWatched: (id) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          const nextWatched = !prev.watched;
          return {
            progressById: {
              ...state.progressById,
              [id]: {
                ...prev,
                watched: nextWatched,
                lastWatchedAt: nextWatched
                  ? new Date().toISOString()
                  : prev.lastWatchedAt,
              },
            },
          };
        }),

      toggleWatchlist: (id) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          return {
            progressById: {
              ...state.progressById,
              [id]: { ...prev, watchlist: !prev.watchlist },
            },
          };
        }),

      setRating: (id, rating) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          return {
            progressById: {
              ...state.progressById,
              [id]: { ...prev, rating },
            },
          };
        }),

      setReview: (id, review, reviewHasSpoilers) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          return {
            progressById: {
              ...state.progressById,
              [id]: { ...prev, review, reviewHasSpoilers },
            },
          };
        }),

      incrementRewatch: (id) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          return {
            progressById: {
              ...state.progressById,
              [id]: {
                ...prev,
                watched: true,
                rewatchCount: prev.rewatchCount + 1,
                lastWatchedAt: new Date().toISOString(),
              },
            },
          };
        }),

      toggleCreditsSeen: (id, kind) =>
        set((state) => {
          const prev = state.progressById[id] ?? defaultTitleProgress();
          return {
            progressById: {
              ...state.progressById,
              [id]: {
                ...prev,
                midCreditsSeen:
                  kind === "mid" ? !prev.midCreditsSeen : prev.midCreditsSeen,
                postCreditsSeen:
                  kind === "post"
                    ? !prev.postCreditsSeen
                    : prev.postCreditsSeen,
              },
            },
          };
        }),

      bulkMarkWatched: (ids, watched) =>
        set((state) => {
          const next = { ...state.progressById };
          const now = new Date().toISOString();
          for (const id of ids) {
            const prev = next[id] ?? defaultTitleProgress();
            next[id] = {
              ...prev,
              watched,
              lastWatchedAt: watched ? now : prev.lastWatchedAt,
            };
          }
          return { progressById: next };
        }),

      setSnappedIds: (snappedIds) => set({ snappedIds }),
      unlockStone: (stoneId) =>
        set((state) =>
          state.unlockedStones.includes(stoneId)
            ? state
            : { unlockedStones: [...state.unlockedStones, stoneId] }
        ),
    }),
    {
      name: "multiverse-timeline-v1",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
