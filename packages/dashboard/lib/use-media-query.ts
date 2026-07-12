"use client";

import { useEffect, useState } from "react";

/**
 * SSR-safe media-query hook. Defaults to `initial` before hydration so the
 * server render stays deterministic, then syncs to the real match on mount.
 */
export function useMediaQuery(query: string, initial = false): boolean {
  const [matches, setMatches] = useState(initial);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);

  return matches;
}

/** True on the Tailwind `lg` breakpoint (>=1024px). Defaults to desktop on SSR. */
export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 1024px)", true);
}
