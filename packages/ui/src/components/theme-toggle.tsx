"use client";

import { useEffect, useState } from "react";
import { cn } from "../lib/cn";
import type { ThemeName } from "../tokens";

export interface ThemeToggleProps {
  lightLabel: string;
  darkLabel: string;
  className?: string;
}

const STORAGE_KEY = "linooks:theme";
const THEME_EVENT = "linooks-theme-change";

/** The only persistence this component writes is the chosen light/dark appearance. */
export function ThemeToggle({ lightLabel, darkLabel, className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<ThemeName>("dark");

  useEffect(() => {
    function sync(event?: Event) {
      let next: ThemeName = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      if (
        event?.type === THEME_EVENT &&
        event instanceof CustomEvent &&
        (event.detail === "light" || event.detail === "dark")
      ) {
        next = event.detail;
      } else {
        if (event instanceof StorageEvent && event.key !== STORAGE_KEY) return;
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved === "light" || saved === "dark") next = saved;
        } catch {
          /* Theme still works when local storage is disabled. */
        }
      }
      document.documentElement.dataset.theme = next;
      setTheme(next);
    }
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function toggle() {
    const next: ThemeName = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* No account or session storage fallback. */
    }
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
  }

  const label = theme === "dark" ? lightLabel : darkLabel;
  return (
    <button
      type="button"
      className={cn("lk-theme-toggle", className)}
      onClick={toggle}
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
        focusable="false"
      >
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z" />
        )}
      </svg>
      <span>{label}</span>
    </button>
  );
}
