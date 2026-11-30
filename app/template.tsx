"use client";

import { ReactNode, useRef } from "react";
import { motion, MotionConfig } from "framer-motion";

/** Re-mounts on every navigation (unlike layout.tsx, which persists), giving
 * every route change the same Apple-grade spatial entrance: a soft blur/scale
 * settle rather than an abrupt swap.
 *
 * Reduced motion is handled by <MotionConfig reducedMotion="user">, not by
 * branching on useReducedMotion(): that hook is null on the server, so a
 * reduced-motion visitor's first client render returned a different tree
 * than the SSR HTML (hydration mismatch). MotionConfig keeps the markup
 * identical on both sides and lets Framer drop the transform (y/scale) part
 * of the entrance for those users at runtime — leaving only a short
 * opacity/blur fade, which involves no movement. It also applies to every
 * Framer animation inside the page. */
export default function Template({ children }: { children: ReactNode }) {
  const nodeRef = useRef<HTMLDivElement>(null);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={nodeRef}
        initial={{ opacity: 0, y: 12, scale: 0.994, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        onAnimationComplete={() => {
          // transform/filter — even at their settled identity values — create
          // a new containing block for `position: fixed` descendants. This
          // version of framer-motion's types don't expose a `transitionEnd`
          // prop to snap them to their true CSS-initial value, so clear the
          // inline styles directly once the entrance animation finishes.
          // (The two modals that actually render `position: fixed` content —
          // LagosInspectionModal, LandedCostDrawer — are also portaled to
          // `document.body` as a structural fix that doesn't depend on this
          // timing at all; this is a secondary safeguard for anything else.)
          const node = nodeRef.current;
          if (node) {
            node.style.transform = "";
            node.style.filter = "";
          }
        }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
