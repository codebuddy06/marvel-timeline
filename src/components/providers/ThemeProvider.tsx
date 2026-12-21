"use client";

import { useEffect, useRef } from "react";
import { useWatchStore } from "@/store/useWatchStore";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useWatchStore((state) => state.theme);
  const initializedRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (!initializedRef.current) {
      initializedRef.current = true;
      root.dataset.theme = theme;
      return;
    }

    root.classList.add("theme-switching");
    root.dataset.theme = theme;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        root.classList.remove("theme-switching");
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      root.classList.remove("theme-switching");
    };
  }, [theme]);

  return <>{children}</>;
}
