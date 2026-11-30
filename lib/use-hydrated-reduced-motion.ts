"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Hydration-safe replacement for framer-motion's useReducedMotion().
 *
 * That hook reads the media query synchronously, so on a reduced-motion
 * visitor's first client render it returns `true` while the server (which
 * can't know) rendered the `false`/null branch — any component branching on
 * it in render (different styles, a different tree) then mismatches the SSR
 * HTML. useSyncExternalStore uses the server snapshot (`false`) during
 * hydration and re-renders with the real value immediately after; on
 * client-side navigations it returns the real value on the first render.
 * It also tracks live changes to the OS setting.
 */
export function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
