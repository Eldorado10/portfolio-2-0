/**
 * Subscribe to a media query from JS. CSS should read media queries directly —
 * use this only where a decision has to be made in JS: skipping Lenis under
 * reduced motion, or mounting the 3D canvas only on desktop.
 *
 * The MediaQueryList and its subscribe function are cached per query string so
 * useSyncExternalStore gets a stable reference and does not resubscribe on
 * every render.
 */
import { useSyncExternalStore } from "react";

type Entry = {
  mql: MediaQueryList;
  subscribe: (onChange: () => void) => () => void;
};

const cache = new Map<string, Entry>();

function entryFor(query: string): Entry {
  const cached = cache.get(query);
  if (cached) return cached;

  const mql = window.matchMedia(query);
  const entry: Entry = {
    mql,
    subscribe: (onChange) => {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
  };
  cache.set(query, entry);
  return entry;
}

export function useMediaQuery(query: string) {
  const { mql, subscribe } = entryFor(query);
  return useSyncExternalStore(subscribe, () => mql.matches);
}
