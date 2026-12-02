"use client";

import { ReactNode, useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  animate as animateMotionValue,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionProps,
  type MotionStyle,
} from "framer-motion";
import {
  ArrowUpRight,
  MessageCircle,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { Vehicle } from "@/lib/types";
import { getWhatsAppUrl } from "@/lib/site-config";
import { useExchangeRate } from "@/lib/fx";
import { buildHeroQueue, getHeroSlideCopy } from "@/lib/hero-queue";
import { useHeroCycle } from "@/lib/use-hero-cycle";
import { HeroPhotoControls, HeroPhotosStage, HeroQueuePills, HeroStudioStage } from "@/components/HeroStage";
import { SegmentedToggle } from "@/components/SegmentedToggle";
import { getVehiclePhotos } from "@/lib/vehicles";
import { getHeroPlate, useAtmosphere, type AtmospherePreset, type HeroPlate } from "@/lib/use-atmosphere";
import { GLA_PLATE_ORDER, GLA_PLATES } from "@/lib/gla-plates";
import { CinematicAtmosphere, PlateLighting } from "@/components/CinematicAtmosphere";
import { resolvePersonaEffect, VehicleStageArt } from "@/components/VehicleStageArt";
import { useHydratedReducedMotion } from "@/lib/use-hydrated-reduced-motion";
import { LagosInspectionModal } from "@/components/LagosInspectionModal";
import { ModfemLogoMark } from "@/components/ui/ModfemLogoMark";

interface DistressHeroProps {
  /** Full inventory; the hero builds a weighted queue from it (flagship GLA
   * first, ~2.4x dwell). */
  vehicles: Vehicle[];
  onOpenLandedCostDrawer: (vehicleId: string) => void;
  ignitionComplete: boolean;
  /** A page-level overlay (landed-cost drawer, nav drawer) is open — holds
   * auto-advance. */
  overlayOpen?: boolean;
}

function SpeedStreaks({ style, className = "" }: { style?: MotionStyle; className?: string }) {
  return (
    <motion.div
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(112deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 2px, transparent 2px, transparent 44px)",
        maskImage: "linear-gradient(90deg, transparent, black 25%, black 75%, transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, black 25%, black 75%, transparent)",
        ...style,
      }}
    />
  );
}

/** Redline tachometer dial for the distress capsule's left chamber — a
 * 5-tick gauge ring with a crimson redline arc and a needle that sweeps up
 * into the red on mount. Uses a framer-motion MotionValue (not a raw CSS
 * keyframe) so the sweep eases from its live angle rather than restarting;
 * respects reduced motion by resting the needle in the redline immediately. */
function TachometerDial() {
  const reducedMotion = useReducedMotion();
  const needleRotate = useMotionValue(-150);
  const ticks = Array.from({ length: 5 });

  useEffect(() => {
    if (reducedMotion) {
      needleRotate.set(-10);
      return;
    }
    const sweep = animateMotionValue(needleRotate, -10, {
      type: "spring",
      stiffness: 120,
      damping: 9,
      delay: 0.3,
    });
    return () => sweep.stop();
  }, [reducedMotion, needleRotate]);

  return (
    <svg viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0 text-[#F43F5E]">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      {ticks.map((_, i) => {
        const angle = (-210 + i * 60) * (Math.PI / 180);
        const x1 = 8 + 5 * Math.cos(angle);
        const y1 = 8 + 5 * Math.sin(angle);
        const x2 = 8 + 6.8 * Math.cos(angle);
        const y2 = 8 + 6.8 * Math.sin(angle);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeLinecap="round"
          />
        );
      })}
      {/* Redline arc — upper-right quadrant */}
      <path d="M 12.6 4.14 A 6 6 0 0 1 13.2 11" fill="none" stroke="#F43F5E" strokeWidth="1.75" strokeLinecap="round" />
      <motion.line
        x1="8"
        y1="8"
        x2="8"
        y2="3"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        style={{ rotate: needleRotate, originX: "8px", originY: "8px" }}
      />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" />
    </svg>
  );
}

/** Minimalist top-down coupe/SUV silhouette for the distress capsule's
 * right chamber, with two emerald headlamp accents signaling the unit is
 * live and ignition-ready. */
function ChassisGlyph() {
  return (
    <svg viewBox="0 0 22 12" className="h-[10px] w-[18px] shrink-0">
      {/* Aerodynamic body, nose pointed right */}
      <path
        d="M 2.5 4 L 2.5 8 C 2.5 8.8 3.2 9.3 4.5 9.3 L 14 9.3 C 16.5 9.3 18.5 8 19.7 6 C 18.5 4 16.5 2.7 14 2.7 L 4.5 2.7 C 3.2 2.7 2.5 3.2 2.5 4 Z"
        fill="none"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="1.25"
      />
      {/* Panoramic roof / windshield pillars */}
      <path
        d="M 9 3.4 C 10.8 2.6 13 2.6 14.8 3.4 M 9 8.6 C 10.8 9.4 13 9.4 14.8 8.6"
        fill="none"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Headlamp pair at the nose */}
      <circle cx="18.6" cy="4.6" r="0.8" fill="#10B981" />
      <circle cx="18.6" cy="7.4" r="0.8" fill="#10B981" />
    </svg>
  );
}

/** Automotive VIN & chassis seal — the medallion inside the verification
 * plaque's left circle. A segmented gauge ring frames a minimal headlamp
 * silhouette over a 6-bar VIN barcode, bisected by a laser-scan line with
 * a verification node, standing in for the stock shield-check icon. */
function VinMedallionIcon() {
  const bars = Array.from({ length: 6 });

  return (
    <svg viewBox="0 0 22 22" className="h-[22px] w-[22px] shrink-0">
      <circle
        cx="11"
        cy="11"
        r="10"
        fill="none"
        stroke="#10B981"
        strokeOpacity="0.35"
        strokeWidth="1"
        strokeDasharray="3 2"
      />
      {/* Upper motif: front chassis / headlamp silhouette */}
      <path
        d="M 6 9.5 C 6 6.8 8.3 5 11 5 C 13.7 5 16 6.8 16 9.5"
        fill="none"
        stroke="white"
        strokeOpacity="0.85"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="7.4" cy="8.4" r="0.6" fill="white" fillOpacity="0.85" />
      <circle cx="14.6" cy="8.4" r="0.6" fill="white" fillOpacity="0.85" />
      {/* Lower motif: VIN barcode bisected by a laser-scan line */}
      {bars.map((_, i) => {
        const x = 7 + i * 1.6;
        return (
          <line
            key={i}
            x1={x}
            y1="12"
            x2={x}
            y2="17"
            stroke="white"
            strokeOpacity="0.7"
            strokeWidth="0.9"
          />
        );
      })}
      <line x1="6" y1="14.5" x2="16" y2="14.5" stroke="#10B981" strokeOpacity="0.25" strokeWidth="3" />
      <line x1="6" y1="14.5" x2="16" y2="14.5" stroke="#10B981" strokeWidth="1" />
      <circle cx="16.5" cy="14.5" r="1" fill="#10B981" />
    </svg>
  );
}

const HERO_NAV_ITEMS = [
  { key: "inventory", href: "/inventory", label: "Inventory" },
  { key: "track", href: "/track", label: "Track" },
  { key: "swap", href: "/request", label: "Car Upgrade & Swap" },
];

/** Hero-only magnetic gliding nav pill — a deliberate, scoped exception to
 * the Arena Aesthetic's flat-carbon rule (see CLAUDE.md "Primary Navigation
 * Exception"). A single shared `layoutId` span slides between whichever
 * link is hovered, snapping back to nothing (plain text) once the pointer
 * leaves the nav entirely. */
function HeroNav() {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  return (
    <nav className="flex items-center gap-1" onMouseLeave={() => setHoveredKey(null)}>
      {HERO_NAV_ITEMS.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          prefetch={true}
          onMouseEnter={() => setHoveredKey(item.key)}
          className="relative px-4 py-2 text-[10px] font-medium uppercase tracking-widest text-white/80 transition-colors duration-300 hover:text-white"
        >
          {hoveredKey === item.key && (
            <motion.span
              layoutId="modfem-nav-pill"
              className="absolute inset-0 -z-10 rounded-full border border-white/25 bg-white/10 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)]"
              transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.7 }}
            />
          )}
          <span className="relative">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function RailButton({
  onClick,
  label,
  icon,
}: {
  onClick: () => void;
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/20"
    >
      {icon}
    </button>
  );
}

/** Longest the first-visit carousel hold waits on the flagship plate. */
const FLAGSHIP_LOAD_HOLD_CAP_MS = 30_000;

/** The GLA flagship's scenic stage: three pixel-registered master plates
 * crossfading under the Lagos-time preset, plus the photo-anchored lighting.
 * Load state lives here, so it resets whenever the stage remounts (each
 * return to the GLA slide): the stage keeps showing the last loaded plate
 * until the newly active one is ready (the clock-driven preset can flip
 * day → night right after hydration), and the lighting (flares, rain,
 * headlight optics) stays faded out until the plate under it has painted,
 * so it never floats over an empty or half-painted frame. */
function GlaPlateStage({
  vehicle,
  preset,
  arrivalKey,
  arrivalMotion,
  scrollStyle,
  onActivePlateReady,
}: {
  vehicle: Vehicle;
  preset: AtmospherePreset;
  arrivalKey: number;
  arrivalMotion: MotionProps;
  scrollStyle: MotionStyle | undefined;
  /** Fires once the active plate has fully loaded (or failed for good). */
  onActivePlateReady?: () => void;
}) {
  const activePlate = getHeroPlate(preset);
  const [loadedPlates, setLoadedPlates] = useState<ReadonlySet<HeroPlate>>(() => new Set());
  const markPlateLoaded = (plate: HeroPlate) =>
    setLoadedPlates((prev) => (prev.has(plate) ? prev : new Set(prev).add(plate)));
  const platesReady = loadedPlates.has(activePlate);
  useEffect(() => {
    if (platesReady) onActivePlateReady?.();
  }, [platesReady, onActivePlateReady]);
  const shownPlate: HeroPlate = platesReady
    ? activePlate
    : (GLA_PLATE_ORDER.find((plate) => loadedPlates.has(plate)) ?? activePlate);

  return (
    <>
      {/* Ambient studio floor under the plates: what the first
          milliseconds of a cold load show before even the inline
          blur placeholder decodes — a soft lit-arena falloff, never
          a flat black box with a hard edge. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_90%_75%_at_62%_42%,#2a2e36_0%,#16181d_55%,#0A0B0E_100%)]"
      />
      {/* Scenic stage background */}
      <motion.div
        className="absolute inset-0"
        style={scrollStyle}
      >
        <motion.div
          key={arrivalKey}
          className="relative h-full w-full"
          {...arrivalMotion}
        >
          {GLA_PLATE_ORDER.map((plate) => {
            const isActive = plate === activePlate;
            return (
              <Image
                key={plate}
                src={GLA_PLATES[plate].src}
                alt={`${vehicle.name} — scenic highway stage, ${GLA_PLATES[plate].label}`}
                fill
                unoptimized
                // SSR always starts on the day preset, so the day
                // plate is the one worth a <link rel="preload">.
                preload={plate === "day"}
                loading="eager"
                fetchPriority={isActive ? "high" : "low"}
                decoding={isActive ? "sync" : "async"}
                placeholder="blur"
                blurDataURL={GLA_PLATES[plate].blurDataURL}
                onLoad={() => markPlateLoaded(plate)}
                // A plate that can't load must not hold the lighting or the
                // carousel forever; the blur placeholder stays up instead.
                onError={() => markPlateLoaded(plate)}
                className="object-cover object-center transition-opacity duration-1000 ease-out"
                style={{ opacity: shownPlate === plate ? 1 : 0 }}
              />
            );
          })}
        </motion.div>
      </motion.div>

      {/* Text-legibility scrim darkens the base plate only — the cinematic
          lighting layer below renders on top of it, so each profile's bloom/
          rim-light/beam-cone reads at full intended contrast instead of
          being crushed under the scrim. */}
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/70 via-transparent to-zinc-950/30" />

      {/* Lighting waits for the active plate's full image, then
          fades in. The art wrapper carries mix-blend-screen itself:
          an opacity fade isolates its children, so their own screen
          blend would otherwise only reach this wrapper mid-fade. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out ${
          platesReady ? "opacity-100" : "opacity-0"
        }`}
      >
        <CinematicAtmosphere preset={preset} />
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700 ease-out ${
          platesReady ? "opacity-100" : "opacity-0"
        }`}
      >
        <VehicleStageArt effect={resolvePersonaEffect(vehicle)} />
      </div>

      {/* Photo-anchored lighting (headlight optics, DRLs, village lights).
          Mirrors the photo's two motion wrappers with identical props so
          it tracks the arrival + scroll zoom exactly, and sits above the
          scrim so the light reads at full strength. mix-blend-screen is
          on this outermost wrapper because the motion transforms create
          stacking contexts — a blend mode set any deeper would only blend
          within that isolated group, never with the photo. */}
      <motion.div
        className={`pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700 ease-out ${
          platesReady ? "opacity-100" : "opacity-0"
        }`}
        style={scrollStyle}
      >
        <motion.div key={arrivalKey} className="relative h-full w-full" {...arrivalMotion}>
          <PlateLighting preset={preset} />
        </motion.div>
      </motion.div>

    </>
  );
}

export function DistressHero({
  vehicles,
  onOpenLandedCostDrawer,
  ignitionComplete,
  overlayOpen = false,
}: DistressHeroProps) {
  // Hydration-safe: this value picks styles/motion props in render, so it
  // must match the server's (motion-on) markup during hydration.
  const reducedMotion = useHydratedReducedMotion();
  const { scrollY } = useScroll();
  const scrollScale = useTransform(scrollY, [0, 600], [1, 1.16]);
  const scrollYOffset = useTransform(scrollY, [0, 600], [0, 28]);
  const scrollStreakOpacity = useTransform(scrollY, [0, 600], [0, 1]);

  const [arrivalKey, setArrivalKey] = useState(0);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const atmosphere = useAtmosphere();
  const heroRef = useRef<HTMLElement>(null);

  const fx = useExchangeRate();
  const slides = buildHeroQueue(vehicles);
  const cycle = useHeroCycle(slides.length, {
    reducedMotion,
    overlayOpen: overlayOpen || inspectionOpen,
    rootRef: heroRef,
  });
  const slide = slides[cycle.index];
  const vehicle = slide.vehicle;

  // Studio View vs Actual Photos, remembered per vehicle: advancing to any
  // other car derives back to "studio" with no reset effect needed.
  const [view, setView] = useState<{ vehicleId: string; mode: "studio" | "photos"; photo: number }>({
    vehicleId: "",
    mode: "studio",
    photo: 0,
  });
  const viewMode = view.vehicleId === vehicle.id ? view.mode : "studio";
  const photoIndex = view.vehicleId === vehicle.id ? view.photo : 0;
  const photoCount = getVehiclePhotos(vehicle).length;
  // On the first visit the carousel holds on the GLA flagship until its
  // active plate has actually painted, so a slow connection still gets the
  // full flagship hero before the countdown rotates to the next car. Once
  // ready it stays ready (later returns are served from cache). The cap is a
  // backstop against a stalled request pinning the carousel indefinitely.
  const [flagshipStageReady, setFlagshipStageReady] = useState(false);
  const markFlagshipStageReady = useCallback(() => setFlagshipStageReady(true), []);
  useEffect(() => {
    if (flagshipStageReady) return;
    const cap = setTimeout(markFlagshipStageReady, FLAGSHIP_LOAD_HOLD_CAP_MS);
    return () => clearTimeout(cap);
  }, [flagshipStageReady, markFlagshipStageReady]);
  const holdForFlagshipMedia = !flagshipStageReady && slide.mode === "plates" && viewMode === "studio";
  // Inspecting real photos holds auto-cycling for as long as it's open.
  const cyclePaused = cycle.paused || viewMode === "photos" || holdForFlagshipMedia;
  const copy = getHeroSlideCopy(slide, fx.rate);
  const flagshipIndex = slides.findIndex((s) => s.isFlagship);
  const flagship = flagshipIndex >= 0 ? slides[flagshipIndex].vehicle : null;

  // Horizontal swipe on the stage steps through the queue (touch only).
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const onStageTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    swipeStart.current = { x: t.clientX, y: t.clientY };
  };
  const onStageTouchEnd = (e: TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) cycle.step(dx < 0 ? 1 : -1);
  };
  const slideMotion = reducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } }
    : {
        initial: { opacity: 0, scale: 1.04 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.99 },
        transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] as const },
      };
  const copyMotion = reducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
      };

  // Arrival drive-in: starts pulled-in/offset (pre-ignition rest pose) and
  // decelerates to the resting frame, settling 0.4deg nose-down like a
  // car braking to a stop.
  const arrivalState = ignitionComplete
    ? { scale: 1, x: "0%", y: "0%", rotate: 0.4 }
    : { scale: 1.12, x: "-1.2%", y: "-0.8%", rotate: 0 };

  // Shared by the photo plates and <PlateLighting> so both always move as one.
  const arrivalMotion = {
    initial: { scale: 1.12, x: "-1.2%", y: "-0.8%", rotate: 0 },
    animate: reducedMotion ? { scale: 1, x: "0%", y: "0%", rotate: 0 } : arrivalState,
    transition: { duration: 1.6, ease: [0.16, 1, 0.3, 1] as const },
  };

  return (
    <section
      ref={heroRef}
      id="home-hero"
      className="relative min-h-[100svh] w-full overflow-hidden bg-zinc-950"
      onTouchStart={cycle.onTouchStart}
      onTouchEnd={cycle.onTouchEnd}
      onTouchCancel={cycle.onTouchEnd}
    >
      {/* Foreground content */}
      <div className="relative z-20 flex min-h-[100svh] w-full flex-col lg:flex-row">
        {/* LEFT: Frosted glass architectural pillar — leaves the car and
            highway on the right 70% completely unobstructed */}
        <div className="flex w-full min-w-0 flex-col justify-between overflow-visible border-r border-white/[0.14] bg-black/45 p-6 shadow-[inset_-1px_0_0_0_rgba(255,255,255,0.12)] backdrop-blur-2xl sm:p-8 lg:min-h-screen lg:w-[30%] lg:p-12"
          onPointerEnter={(e) => e.pointerType === "mouse" && cycle.setHovered(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && cycle.setHovered(false)}
        >
          <Link
            href="/"
            aria-label="Modfem Autos — Home"
            className="hidden h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-[#101216] transition-colors lg:flex duration-200 hover:border-white/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0B0E]"
          >
            <ModfemLogoMark className="h-auto w-7 text-white" />
          </Link>

          <div className="flex flex-col gap-5">
            {/* popLayout: the outgoing copy is lifted out of flow and fades
                while the new copy fades in at the same moment, so the
                headline never lags the (instantly bound) spec card. */}
            <div className="relative min-w-0 max-w-full">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={vehicle.id} className="flex w-full min-w-0 max-w-full flex-col gap-5" {...copyMotion}>
                <div className="inline-flex w-fit max-w-full flex-nowrap items-center gap-2 rounded-full border border-white/12 bg-[#101216] p-1 pr-3 shadow-[0_10px_30px_rgba(0,0,0,0.65)]">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 ${
                      copy.statusTone === "distress"
                        ? "border-[#F43F5E]/35 bg-[#F43F5E]/15"
                        : "border-emerald-500/30 bg-[#0A0B0E]"
                    }`}
                  >
                    {copy.statusTone === "distress" && <TachometerDial />}
                    <span
                      className={`whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase leading-none tracking-[0.12em] ${
                        copy.statusTone === "distress" ? "text-[#F43F5E]" : "text-emerald-400"
                      }`}
                    >
                      {copy.statusChip}
                    </span>
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                    <ChassisGlyph />
                    <span className="truncate whitespace-nowrap font-mono text-[9.5px] uppercase leading-none tracking-[0.1em] text-white/85">
                      {copy.locationChip}
                    </span>
                    <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-[#10B981]" />
                  </span>
                </div>

                <h1 className="break-words text-4xl font-medium leading-[1.05] tracking-tight text-white sm:text-5xl">
                  {copy.headline[0]}
                  <br />
                  {copy.headline[1]}
                </h1>

                <p className="max-w-full break-words text-sm font-light leading-relaxed text-zinc-300 sm:max-w-sm">{copy.description}</p>
              </motion.div>
            </AnimatePresence>
            </div>

            <div className="flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  slide.isFlagship ? setInspectionOpen(true) : onOpenLandedCostDrawer(vehicle.id)
                }
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[10px] font-medium uppercase tracking-widest text-zinc-950 transition-colors hover:bg-zinc-200 sm:w-fit"
              >
                {slide.isFlagship ? <>Inspect Real Lagos Photos &amp; Specs</> : <>Inspect Landed Cost Breakdown</>}
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              </button>
              <div className="grid w-full grid-cols-1 gap-2.5 sm:w-fit sm:grid-cols-2 lg:w-full xl:w-fit">
                <Link
                  href="/inventory"
                  className="flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-white/20 bg-[#101216] px-5 text-[10px] font-medium uppercase tracking-widest text-white transition-colors hover:border-white/40"
                >
                  Explore Inventory
                </Link>
                <Link
                  href="/request"
                  className="flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-white/20 bg-[#101216] px-5 text-[10px] font-medium uppercase tracking-widest text-white transition-colors hover:border-white/40"
                >
                  Request a Car
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 lg:mt-0">
            <div className="relative flex w-full max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/12 bg-[#101216] p-3 shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
              <span className="absolute left-2 top-2 h-[2px] w-[2px] rounded-full bg-white/20" />
              <span className="absolute right-2 top-2 h-[2px] w-[2px] rounded-full bg-white/20" />
              <span className="absolute bottom-2 left-2 h-[2px] w-[2px] rounded-full bg-white/20" />
              <span className="absolute bottom-2 right-2 h-[2px] w-[2px] rounded-full bg-white/20" />

              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#10B981]/35 bg-[#0A0B0E]">
                <VinMedallionIcon />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate whitespace-nowrap font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
                    {copy.verifiedTitle}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[9px] tracking-[0.1em] ${
                      copy.verifiedTag === "[VERIFY]" ? "text-amber-400" : "text-[#10B981]"
                    }`}
                  >
                    {copy.verifiedTag}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 whitespace-nowrap border-t border-white/10 pt-1.5 font-mono text-[10px] uppercase tracking-[0.08em]">
                  <span className="truncate text-white/60">{copy.locationLabel}</span>
                  <span className="tnum shrink-0 font-semibold text-white/95">{copy.priceLabel}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Scenic stage overlays */}
        <div
          className="relative flex w-full flex-col lg:min-h-screen lg:w-[70%] lg:justify-between lg:p-10"
          onTouchStart={onStageTouchStart}
          onTouchEnd={onStageTouchEnd}
        >
          {/* Backdrop (photo plates + scrim + lighting + streaks), bounded to
              a landscape box on phones/tablets so the photo isn't blown up
              ~3x to cover the whole stacked portrait hero (which showed a
              blurry headlight close-up instead of the car). On lg it extends
              left by the pillar's width (30/70 = 42.857% of this column) to
              sit behind the full section exactly as before; -z-10 keeps it
              under the frosted pillar inside the z-20 foreground context. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:inset-y-0 lg:right-0 lg:-left-[42.857143%] lg:aspect-auto">
          {/* Weighted vehicle stage: one crossfading slide per inventory
              vehicle. The GLA slide keeps its day/dusk/night master plates
              and the calibrated headlight optics; every other vehicle gets
              a photo or flyer-card stage with ambient studio rim light only
              (headlight optics are camera-angle specific). */}
          <AnimatePresence initial={false}>
            <motion.div key={`${vehicle.id}-${viewMode}`} className="absolute inset-0" {...slideMotion}>
              {viewMode === "photos" ? (
                <HeroPhotosStage vehicle={vehicle} index={photoIndex} />
              ) : slide.mode === "plates" ? (
                <GlaPlateStage
                  // Replaying the drive-in remounts the plate <img>s, so
                  // their load tracking starts over with them.
                  key={arrivalKey}
                  vehicle={vehicle}
                  preset={atmosphere.preset}
                  arrivalKey={arrivalKey}
                  arrivalMotion={arrivalMotion}
                  scrollStyle={reducedMotion ? undefined : { scale: scrollScale, y: scrollYOffset }}
                  onActivePlateReady={markFlagshipStageReady}
                />
              ) : (
                <HeroStudioStage key={vehicle.heroRenderUrl ?? "none"} vehicle={vehicle} priority />
              )}
            </motion.div>
          </AnimatePresence>

          {/* One-shot arrival speed streak flash */}
          <motion.div
            key={`arrival-streak-${arrivalKey}`}
            initial={{ opacity: ignitionComplete ? 0.8 : 0 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 1.1, delay: 0.1 }}
          >
            <SpeedStreaks />
          </motion.div>
          {/* Scroll-driven speed streaks — desktop only: on phones the stage
              sits at the top of the page, so any scroll would lay these hard
              lines over the persona render and its atmosphere. */}
          <SpeedStreaks
            className="hidden lg:block"
            style={reducedMotion ? { opacity: 0 } : { opacity: scrollStreakOpacity }}
          />

          </div>
          {viewMode === "photos" && (
            <HeroPhotoControls
              vehicle={vehicle}
              index={photoIndex}
              onIndexChange={(photo) => setView({ vehicleId: vehicle.id, mode: "photos", photo })}
            />
          )}
          {/* Holds the backdrop box's space in the mobile flow. */}
          <div aria-hidden className="aspect-[4/3] w-full sm:aspect-[16/10] lg:hidden" />
          {/* Top floating nav — desktop only; below lg the shared sticky
              TopNav (rendered by app/page.tsx) takes over, and the global
              FloatingWhatsAppBar is the one WhatsApp shortcut. */}
          <div className="hidden items-center justify-between lg:flex">
            <HeroNav />
            <a
              href={getWhatsAppUrl(
                `Hi Modfem, I'd like to talk about sourcing a car from Canada to Nigeria.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Modfem"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500 text-zinc-950 transition-colors hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
            </a>
          </div>

          {/* Right vertical rail */}
          <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-5 lg:flex xl:right-8">
            <span
              className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/60"
              style={{ writingMode: "vertical-rl" }}
            >
              Vaughan Ontario &middot; Lagos Nigeria
            </span>
            <div className="flex flex-col gap-3">
              <RailButton
                onClick={() => onOpenLandedCostDrawer(vehicle.id)}
                label="Open Landed Cost Drawer"
                icon={<Wallet className="h-4 w-4" strokeWidth={1.5} />}
              />
              <RailButton
                onClick={() => {
                  if (flagshipIndex >= 0 && cycle.index !== flagshipIndex) cycle.select(flagshipIndex);
                  setArrivalKey((prev) => prev + 1);
                }}
                label="Replay Drive-In Motion"
                icon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
              />
            </div>
          </div>

          {/* Bottom bar: weighted progress pills, then the active vehicle's
              spec card + WhatsApp claim. */}
          <div className="relative -mt-5 flex flex-col gap-3 px-4 pb-8 sm:-mt-8 sm:px-6 lg:mt-0 lg:gap-4 lg:px-0 lg:pb-0 lg:pr-2">
            <div className="flex flex-col gap-2 lg:max-w-[560px]">
              <div className="w-full max-w-[20rem] rounded-full bg-[#101216]/95">
                <SegmentedToggle
                  value={viewMode}
                  onChange={(mode) => setView({ vehicleId: vehicle.id, mode, photo: 0 })}
                  options={[
                    { label: "Studio View", value: "studio" },
                    { label: `Actual Photos (${photoCount})`, value: "photos" },
                  ]}
                />
              </div>
              <HeroQueuePills
                slides={slides}
                index={cycle.index}
                runId={cycle.runId}
                paused={cyclePaused}
                onSelect={cycle.select}
                onAdvance={cycle.advance}
                onHoverChange={cycle.setHovered}
                reducedMotion={reducedMotion}
              />
            </div>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-4">
              <div className="grid grid-cols-3 gap-4 rounded-2xl border border-white/12 bg-[#1C1E22]/82 px-5 py-4 backdrop-blur-xl sm:gap-6 sm:px-7">
                {copy.specs.map((spec) => (
                  <div key={spec.caption} className="min-w-0">
                    <p className="break-words text-sm font-medium text-white sm:text-base">{spec.value}</p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-widest text-zinc-400">{spec.caption}</p>
                  </div>
                ))}
              </div>

              <a
                href={copy.claimUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={copy.claimLabel}
                className="flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-zinc-950 transition-colors hover:bg-emerald-400 lg:h-14 lg:min-h-0 lg:w-14 lg:px-0"
              >
                <span className="text-[11px] font-semibold uppercase tracking-widest lg:hidden">
                  Claim on WhatsApp
                </span>
                <ArrowUpRight className="h-5 w-5" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {flagship && (
        <LagosInspectionModal
          vehicle={flagship}
          isOpen={inspectionOpen}
          onClose={() => setInspectionOpen(false)}
          onOpenLandedCostSheet={() => {
            setInspectionOpen(false);
            onOpenLandedCostDrawer(flagship.id);
          }}
        />
      )}
    </section>
  );
}
