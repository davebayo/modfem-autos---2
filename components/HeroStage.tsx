"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HeroSlide } from "@/lib/hero-queue";
import { Vehicle } from "@/lib/types";
import { getVehiclePhotos } from "@/lib/vehicles";
import { isAllowedMediaUrl } from "@/lib/store-shared";
import { resolvePersonaEffect, StudioRimLight, VehicleStageArt } from "@/components/VehicleStageArt";

/** Remote (https) media from the admin console renders unoptimized so it
 * never trips next/image's remotePatterns check; site paths stay optimized. */
const isRemote = (url: string) => /^https:\/\//i.test(url);

/** Legibility scrim matching the GLA stage's, so the spec card, pills and
 * view toggle read the same over any vehicle. */
function StageScrim() {
  return <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-zinc-950/35" />;
}

/** Full-bleed, heavily blurred + darkened copy of an image: an edge-to-edge
 * cinematic backdrop that makes any aspect ratio or low-res capture framed
 * in front of it look intentional (the blur hides the low resolution). */
function BlurredBackdrop({ src }: { src: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0A0B0E]">
      <Image
        src={src}
        alt=""
        aria-hidden
        fill
        sizes="40vw"
        unoptimized={isRemote(src)}
        className="scale-125 object-cover opacity-55 blur-2xl saturate-[0.8]"
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,11,14,0.25),rgba(10,11,14,0.85))]" />
    </div>
  );
}

/** The studio fallback while a vehicle has no loadable render: a dark,
 * photo-free editorial stage (raw lot photos are reserved for "Actual
 * Photos") with the vehicle's name set large and a pointer to the toggle. */
function DarkStageCard({ vehicle, showCopy = true }: { vehicle: Vehicle; showCopy?: boolean }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(ellipse 65% 55% at 50% 40%, #1b1f27 0%, #0f1116 55%, #0A0B0E 100%)",
      }}
    >
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 pb-10 text-center sm:gap-3 sm:pb-14 lg:left-[30%] lg:px-24 lg:pb-[17rem] lg:pt-24 ${
          showCopy ? "" : "hidden"
        }`}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-emerald-400/80">
          {vehicle.year} · {vehicle.make}
        </p>
        <p className="max-w-full break-words text-3xl font-medium tracking-tight text-white/90 sm:text-6xl lg:text-7xl">
          {vehicle.model}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
          {vehicle.specs.engine} · {vehicle.specs.drivetrain}
        </p>
        <span className="mt-1 whitespace-nowrap rounded-full border border-white/12 bg-[#101216]/90 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/50 sm:mt-2">
          Studio render in production<span className="hidden sm:inline"> · see Actual Photos</span>
        </span>
      </div>
      {/* Floor line + cool rim light give the empty stage depth. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[28%] h-px bg-gradient-to-r from-transparent via-white/12 to-transparent lg:left-[30%]"
      />
      <StudioRimLight />
    </div>
  );
}

/**
 * Default "Studio View" for every non-GLA vehicle (the GLA keeps its
 * day/dusk/night master plates). Studio View never shows raw lot photos —
 * those are reserved for "Actual Photos":
 *  - `heroRenderUrl` (a dedicated persona render under /images/hero/ or an
 *    https URL) full-bleed, object-cover, labelled "Studio render", with the
 *    vehicle's `personaEffect` atmosphere (<VehicleStageArt>) over it;
 *  - otherwise — or while/if that file fails to load — the photo-free
 *    <DarkStageCard>. The card is always the base layer and the render fades
 *    in only on a successful load, so a not-yet-delivered render file never
 *    shows a broken image; dropping the file at its path makes it appear.
 */
export function HeroStudioStage({ vehicle, priority }: { vehicle: Vehicle; priority: boolean }) {
  const label = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const renderUrl =
    vehicle.heroRenderUrl && isAllowedMediaUrl(vehicle.heroRenderUrl) ? vehicle.heroRenderUrl : null;
  const [renderState, setRenderState] = useState<"loading" | "loaded" | "failed">("loading");

  return (
    <div className="absolute inset-0 bg-[#0A0B0E]">
      {/* Base layer. Once the render has faded in over it, it's hidden
          (after the 500ms fade, so there's no flash) so assistive tech
          doesn't announce "render in production" over a loaded render. */}
      <div
        aria-hidden={renderState === "loaded"}
        className={`absolute inset-0 ${renderState === "loaded" ? "invisible [transition:visibility_0s_500ms]" : ""}`}
      >
        {/* While a render is still loading, show the empty dark stage only —
            "render in production" is reserved for a vehicle that has no
            render (or whose file failed), not one that's on its way. */}
        <DarkStageCard vehicle={vehicle} showCopy={!renderUrl || renderState === "failed"} />
      </div>
      {renderUrl && renderState !== "failed" && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            renderState === "loaded" ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Desktop framing: the copy panel covers the hero's left ~30%, so
              a car composed left of centre (e.g. the MDX's nose and Jewel
              Eye lamps) would hide under it. On lg the sharp render lives in
              the stage column (left-[30%]) like Actual Photos, with a blurred
              copy of itself behind the panel; phones stay full-bleed. */}
          <div className="hidden lg:block">
            <BlurredBackdrop src={renderUrl} />
          </div>
          <div className="absolute inset-0 lg:left-[30%]">
            <Image
              src={renderUrl}
              alt={`${label} — studio render`}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 70vw, 100vw"
              unoptimized={isRemote(renderUrl)}
              className="object-cover object-center"
              onLoad={() => setRenderState("loaded")}
              onError={() => setRenderState("failed")}
            />
          </div>
          <StageScrim />
          {/* The render's own ambient atmosphere (sunbeams, horizon shimmer,
              fog...), fading in with it. Same box as the sharp render, so the
              photo-anchored effects stay registered to it. */}
          <div className="absolute inset-0 lg:left-[30%]">
            <VehicleStageArt effect={resolvePersonaEffect(vehicle)} />
          </div>
          <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-[#101216]/90 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/60 lg:right-24 lg:top-24">
            Studio render
          </span>
        </div>
      )}
      <StageScrim />
    </div>
  );
}

/**
 * "Actual Photos" visual: the vehicle's real lot / inspection photo, framed
 * with object-contain over a blurred backdrop of itself so varying aspect
 * ratios and low-res captures read as intentional. Lives in the backdrop
 * layer (behind the stage content); its interactive controls are rendered
 * separately by <HeroPhotoControls> in the foreground stage column.
 */
export function HeroPhotosStage({ vehicle, index }: { vehicle: Vehicle; index: number }) {
  const photos = getVehiclePhotos(vehicle);
  const count = photos.length;
  const safeIndex = ((index % count) + count) % count;
  const current = photos[safeIndex];

  return (
    <div className="absolute inset-0">
      <BlurredBackdrop src={current} />
      <div className="absolute inset-0 px-14 pb-10 pt-12 lg:left-[30%] lg:px-28 lg:pb-[17rem] lg:pt-28">
        <div className="relative h-full w-full">
          <Image
            key={current}
            src={current}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} — photo ${safeIndex + 1} of ${count}`}
            fill
            sizes="(min-width: 1024px) 60vw, 90vw"
            unoptimized={isRemote(current)}
            className="object-contain drop-shadow-[0_24px_50px_rgba(0,0,0,0.8)]"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Foreground controls for "Actual Photos": provenance badge, 1 / N counter
 * and previous/next buttons. Rendered inside the stage column (above the
 * -z-10 backdrop, which can't receive clicks) in an overlay that matches the
 * photo box: the 4:3 / 16:10 stage on phones/tablets, the whole column on lg.
 * The overlay itself ignores pointer events; only the buttons take them.
 */
export function HeroPhotoControls({
  vehicle,
  index,
  onIndexChange,
}: {
  vehicle: Vehicle;
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const count = getVehiclePhotos(vehicle).length;
  const safeIndex = ((index % count) + count) % count;
  const verified = vehicle.isSampleEstimate !== true;
  const go = (delta: number) => onIndexChange((((safeIndex + delta) % count) + count) % count);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-[4/3] sm:aspect-[16/10] lg:inset-0 lg:aspect-auto">
      <div className="absolute left-3 top-3 flex items-center gap-2 lg:left-10 lg:top-24">
        <span
          className={`rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] ${
            verified
              ? "border-emerald-500/35 bg-[#0A0B0E]/90 text-emerald-400"
              : "border-amber-400/35 bg-[#0A0B0E]/90 text-amber-300"
          }`}
        >
          {verified ? "Verified lot / inspection photo" : "Flyer capture · [Verify]"}
        </span>
        <span className="tnum rounded-full border border-white/12 bg-[#0A0B0E]/90 px-2.5 py-1 font-mono text-[10px] text-white/75">
          {safeIndex + 1} / {count}
        </span>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous photo"
            className="pointer-events-auto absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#101216]/90 text-white transition-colors hover:border-white/35 lg:left-6 lg:top-[42%]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next photo"
            className="pointer-events-auto absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#101216]/90 text-white transition-colors hover:border-white/35 lg:right-24 lg:top-[42%]"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </>
      )}
    </div>
  );
}

/** Clickable progress pills, widths proportional to each slide's dwell so the
 * GLA's weighting is visible at a glance; the active pill fills over its
 * dwell via the `hero-progress` keyframes (globals.css). */
export function HeroQueuePills({
  slides,
  index,
  runId,
  paused,
  onSelect,
  onAdvance,
  onHoverChange,
  reducedMotion,
}: {
  slides: HeroSlide[];
  index: number;
  runId: number;
  paused: boolean;
  onSelect: (index: number) => void;
  onAdvance: () => void;
  onHoverChange: (hovered: boolean) => void;
  /** No auto-advance: the active pill just shows as filled. */
  reducedMotion: boolean;
}) {
  if (slides.length < 2) return null;
  const active = slides[index];

  return (
    <div
      className="flex flex-col gap-1.5"
      onPointerEnter={(e) => e.pointerType === "mouse" && onHoverChange(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHoverChange(false)}
    >
      <p className="flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.2em] text-white/60">
        <span className="truncate">
          <span className="tnum text-emerald-400/90">
            {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>{" "}
          · {active.vehicle.make} {active.vehicle.model}
        </span>
        {paused && !reducedMotion && <span className="shrink-0 text-white/35">Paused</span>}
      </p>
      <div className="flex w-full items-center gap-1" role="tablist" aria-label="Hero vehicles">
        {slides.map((slide, i) => (
          <button
            key={slide.vehicle.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Show ${slide.vehicle.year} ${slide.vehicle.make} ${slide.vehicle.model}`}
            onClick={() => onSelect(i)}
            className="group flex min-h-[44px] items-center lg:min-h-[28px]"
            style={{ flexGrow: slide.dwellMs, flexBasis: 0 }}
          >
            <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/35">
              {i < index && <span className="absolute inset-0 rounded-full bg-white/70" />}
              {i === index && reducedMotion && <span className="absolute inset-0 rounded-full bg-emerald-400" />}
              {i === index && !reducedMotion && (
                <span
                  key={runId}
                  className="hero-progress-fill absolute inset-0 rounded-full bg-emerald-400"
                  style={{
                    animationDuration: `${slide.dwellMs}ms`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                  onAnimationEnd={onAdvance}
                />
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
