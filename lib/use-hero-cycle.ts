"use client";

import { RefObject, useCallback, useEffect, useRef, useState } from "react";

/** Auto-advance resumes this long after a manual pill pick / swipe. */
const MANUAL_HOLD_MS = 12_000;
/** ...and this long after the last touch ends. */
const TOUCH_HOLD_MS = 4_000;

/** Interaction/visibility reasons tracked as state; reduced-motion and open
 * overlays come straight from props (see `paused` below). */
type PauseReason = "hover" | "touch" | "manual" | "offscreen" | "hidden";

export interface HeroCycle {
  index: number;
  /** Bumps on every (re)start of the active slide's dwell, so the progress
   * animation can be re-keyed to restart from zero. */
  runId: number;
  paused: boolean;
  /** Called by the active progress bar's `animationend`. */
  advance: () => void;
  /** User picked a slide (pill click / swipe): jump and hold auto-advance. */
  select: (index: number) => void;
  step: (delta: 1 | -1) => void;
  setHovered: (hovered: boolean) => void;
  onTouchStart: () => void;
  onTouchEnd: () => void;
}

/**
 * Weighted hero carousel state. Timing itself lives in CSS: each slide's
 * progress bar runs a keyframe animation for exactly that slide's dwell, and
 * pausing just sets `animation-play-state: paused` — so resume picks up the
 * exact remaining time with no JS timer drift. This hook only tracks which
 * slide is active and why (if at all) cycling is paused.
 */
export function useHeroCycle(
  count: number,
  {
    reducedMotion,
    overlayOpen,
    rootRef,
  }: { reducedMotion: boolean; overlayOpen: boolean; rootRef: RefObject<HTMLElement | null> }
): HeroCycle {
  const [index, setIndex] = useState(0);
  const [runId, setRunId] = useState(0);
  const [reasons, setReasons] = useState<Set<PauseReason>>(() => new Set());
  const timers = useRef<{ manual?: ReturnType<typeof setTimeout>; touch?: ReturnType<typeof setTimeout> }>({});

  const setReason = useCallback((reason: PauseReason, on: boolean) => {
    setReasons((prev) => {
      if (prev.has(reason) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(reason);
      else next.delete(reason);
      return next;
    });
  }, []);

  useEffect(() => {
    const onVisibility = () => setReason("hidden", document.visibilityState === "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [setReason]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setReason("offscreen", !entry.isIntersecting), {
      threshold: 0.15,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [rootRef, setReason]);

  useEffect(() => {
    const t = timers.current;
    return () => {
      clearTimeout(t.manual);
      clearTimeout(t.touch);
    };
  }, []);

  // Keep the index valid if the inventory shrinks after hydration.
  const safeIndex = count > 0 ? Math.min(index, count - 1) : 0;

  const advance = useCallback(() => {
    if (count < 2) return;
    setIndex((i) => (i + 1) % count);
    setRunId((r) => r + 1);
  }, [count]);

  const holdManual = useCallback(() => {
    setReason("manual", true);
    clearTimeout(timers.current.manual);
    timers.current.manual = setTimeout(() => setReason("manual", false), MANUAL_HOLD_MS);
  }, [setReason]);

  const select = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
      setRunId((r) => r + 1);
      holdManual();
    },
    [count, holdManual]
  );

  const step = useCallback((delta: 1 | -1) => select(safeIndex + delta), [select, safeIndex]);

  const setHovered = useCallback((hovered: boolean) => setReason("hover", hovered), [setReason]);

  const onTouchStart = useCallback(() => {
    clearTimeout(timers.current.touch);
    setReason("touch", true);
  }, [setReason]);

  const onTouchEnd = useCallback(() => {
    clearTimeout(timers.current.touch);
    timers.current.touch = setTimeout(() => setReason("touch", false), TOUCH_HOLD_MS);
  }, [setReason]);

  return {
    index: safeIndex,
    runId,
    paused: reasons.size > 0 || reducedMotion || overlayOpen || count < 2,
    advance,
    select,
    step,
    setHovered,
    onTouchStart,
    onTouchEnd,
  };
}
