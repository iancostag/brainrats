"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "brainrats_theme";
const THEME_EVENT = "brainrats:theme-changed";

function readThemeFromEnvironment(): Theme {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") return attr;
  }
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {
      return "light";
    }
  }
  return "light";
}

function applyThemeToDocument(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#090D14" : "#111827");
  }
}

export function setAppTheme(next: Theme): void {
  if (typeof window === "undefined") return;
  applyThemeToDocument(next);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

function subscribeTheme(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      applyThemeToDocument(readThemeFromEnvironment());
      listener();
    }
  };
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Hook compartilhado para ler e alternar o tema sem dessincronizar Header e Configurações. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    readThemeFromEnvironment,
    () => "light",
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setAppTheme(next);
  }, []);

  const toggle = useCallback(() => {
    setAppTheme(readThemeFromEnvironment() === "dark" ? "light" : "dark");
  }, []);

  return { theme, setTheme, toggle };
}
