"use client";

import { useSyncExternalStore } from "react";
import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { getWhatsAppUrl } from "@/lib/site-config";
import { useMounted } from "@/lib/use-mounted";

const GENERAL_INQUIRY_MESSAGE =
  "Hi Modfem, I'd like to talk about sourcing a car from Canada to Nigeria.";

function subscribeToScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  window.addEventListener("resize", callback);
  return () => {
    window.removeEventListener("scroll", callback);
    window.removeEventListener("resize", callback);
  };
}

/** True while the home hero (#home-hero) still covers most of the viewport.
 * Measured from the hero element itself rather than a fixed scroll offset:
 * on phones the hero stacks into ~2 screens (copy pillar + vehicle stage),
 * so a "60% of one viewport" threshold revealed this FAB right on top of the
 * hero's own Claim-on-WhatsApp button. */
/** How far (px) the page footer has risen into the viewport, so the FAB can
 * lift by that much and never sit on top of the footer's menu/replay
 * controls when the user reaches the bottom of a page. */
function footerOverlap(): number {
  const footer = document.querySelector("footer");
  if (!footer) return 0;
  return Math.max(0, Math.round(window.innerHeight - footer.getBoundingClientRect().top));
}

function isHeroInView(): boolean {
  const hero = document.getElementById("home-hero");
  if (!hero) return false;
  return hero.getBoundingClientRect().bottom > window.innerHeight * 0.35;
}

/** The site's ONE floating WhatsApp button — hidden on /admin, which is the
 * dealer's internal console, not a buyer-facing surface. Also held back while
 * the home hero is on screen: the hero carries its own WhatsApp triggers
 * (the desktop nav icon and the Claim button), so this FAB would otherwise
 * duplicate/collide with them until the user scrolls past it. */
export function FloatingWhatsAppBar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const mounted = useMounted();
  const heroInView = useSyncExternalStore(subscribeToScroll, isHeroInView, () => true);
  const footerLift = useSyncExternalStore(subscribeToScroll, footerOverlap, () => 0);

  if (pathname?.startsWith("/admin")) return null;

  // Before mount (SSR + the hydration-matching pass), default to "hidden"
  // on the home page so there's no flash of the FAB ahead of scroll
  // position being known on the client.
  const hideForHero = isHome && (!mounted || heroInView);

  const href = getWhatsAppUrl(GENERAL_INQUIRY_MESSAGE);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message Modfem on WhatsApp"
      aria-hidden={hideForHero}
      tabIndex={hideForHero ? -1 : undefined}
      style={footerLift ? { transform: `translateY(-${footerLift}px)` } : undefined}
      className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-40 flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500 px-4 py-3 text-[10px] font-medium uppercase tracking-widest text-zinc-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.4),0_8px_32px_rgba(16,185,129,0.3)] transition-all duration-300 hover:bg-emerald-400 ${
        hideForHero ? "pointer-events-none translate-y-2 opacity-0" : "translate-y-0 opacity-100"
      }`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span className="hidden sm:inline">WhatsApp Dispatch</span>
    </a>
  );
}
