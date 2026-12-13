"use client";

import { useEffect } from "react";
import { useWatchStore } from "@/store/useWatchStore";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useWatchStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
  }, [theme]);

  return <>{children}</>;
}
