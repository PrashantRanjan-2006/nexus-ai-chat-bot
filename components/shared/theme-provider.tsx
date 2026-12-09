"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { ThemeMode } from "@/types";

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

const emptySubscribe = () => () => {};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const [systemDark, setSystemDark] = useState(false);

  const savedTheme: ThemeMode = isClient
    ? ((localStorage.getItem("nexus_theme") as ThemeMode | null) || "light")
    : "light";
  const theme = themeOverride ?? savedTheme;

  const resolvedTheme: "light" | "dark" = !isClient
    ? "light"
    : theme === "system"
    ? systemDark
      ? "dark"
      : "light"
    : theme;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateMedia = () => setSystemDark(media.matches);
    updateMedia();
    media.addEventListener("change", updateMedia);
    return () => media.removeEventListener("change", updateMedia);
  }, []);

  useEffect(() => {
    if (!isClient) return;
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [isClient, resolvedTheme]);

  const setTheme = (next: ThemeMode) => {
    setThemeOverride(next);
    localStorage.setItem("nexus_theme", next);
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
