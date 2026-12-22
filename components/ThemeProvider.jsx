/**
 * components/ThemeProvider.jsx — Dark/light theme context.
 * Persists to localStorage, respects prefers-color-scheme on first visit.
 * Applies "dark" or "light" class to <html>.
 */

"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

const ThemeContext = createContext({ theme: "dark", toggle: () => {} });

// The theme lives in localStorage, so it is read as an external store rather
// than copied into state on mount.
const STORAGE_KEY = "nara-theme";
const listeners = new Set();

function readTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  // Respect OS preference on first visit
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function storeTheme(theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  listeners.forEach((listener) => listener());
}

export function ThemeProvider({ children }) {
  // null on the server and while hydrating. The inline script in app/layout.jsx
  // has already set the <html> class, so nothing is applied before then; starting
  // at "dark" flashed the dark theme for light-theme visitors on every load.
  const theme = useSyncExternalStore(subscribe, readTheme, () => null);

  // Apply class to <html> whenever theme changes
  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
    localStorage.setItem(STORAGE_KEY, theme);
    // Update meta theme-color
    document.querySelector("meta[name='theme-color']")?.setAttribute(
      "content",
      theme === "dark" ? "#0B0907" : "#FCF8EE"
    );
  }, [theme]);

  function toggle() {
    storeTheme(readTheme() === "dark" ? "light" : "dark");
  }

  return (
    <ThemeContext.Provider value={{ theme: theme ?? "dark", toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
