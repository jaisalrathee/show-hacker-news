import { useCallback, useEffect, useState } from "react";

/** useState mirrored to localStorage under `key`. */
export function usePersistentState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (v: T | ((p: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* ignore quota / private mode */
        }
        return next;
      });
    },
    [key]
  );

  return [value, set];
}

/** A Set<number> backed by localStorage, with a toggle helper. */
export function usePersistentSet(key: string): [Set<number>, (id: number) => void, (id: number) => boolean] {
  const [arr, setArr] = usePersistentState<number[]>(key, []);
  const set = new Set(arr);
  const toggle = useCallback(
    (id: number) => {
      setArr((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return [...next];
      });
    },
    [setArr]
  );
  const has = useCallback((id: number) => set.has(id), [arr]); // eslint-disable-line react-hooks/exhaustive-deps
  return [set, toggle, has];
}

/** Apply the theme to <html data-theme> and persist it. */
export function useTheme(): ["light" | "dark", () => void] {
  const [theme, setTheme] = usePersistentState<"light" | "dark">("shn:theme", getInitialTheme());

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#151109" : "#E84E10");
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), [setTheme]);
  return [theme, toggle];
}

function getInitialTheme(): "light" | "dark" {
  try {
    const stored = localStorage.getItem("shn:theme");
    if (stored) return JSON.parse(stored) as "light" | "dark";
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}
