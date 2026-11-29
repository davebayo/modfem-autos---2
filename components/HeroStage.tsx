"use client";

import Image from "next/image";
import { HeroSlide } from "@/lib/hero-queue";
import { Vehicle } from "@/lib/types";

/** Ambient studio rim light used on every non-GLA stage: cool edge kickers
 * and a soft top key light. Deliberately NOT headlight optics — those are
 * calibrated to the GLA plates' exact camera angle and would sit off the
 * lamps on any other photo. */
function StudioRimLight() {
  return (
    <div
      className="pointer-events-none absolute inset-0 mix-blend-screen"
      style={{
        background:
          "radial-gradient(ellipse 60% 45% at 50% 0%, rgba(220,232,255,0.16), transparent 70%), radial-gradient(ellipse 30% 60% at 0% 55%, rgba(170,200,255,0.12), transparent 70%), radial-gradient(ellipse 30% 60% at 100% 55%, rgba(170,200,255,0.12), transparent 70%)",
      }}
    />
  );
}

/** Legibility scrim matching the GLA stage's, so the spec card and pills read
 * the same over any vehicle. */
function StageScrim() {
  return <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-zinc-950/30" />;
}

/** Full-resolution photo, full-bleed. On lg it fills only the stage column
 * (the backdrop box spans the whole section behind the frosted pillar). */
export function HeroPhotoStage({ vehicle }: { vehicle: Vehicle }) {
  return (
    <div className="absolute inset-0 bg-[#0A0B0E]">
      <div className="absolute inset-0 lg:left-[30%]">
        <Image
          src={vehicle.frontImageUrl}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="object-cover object-center"
        />
        <StudioRimLight />
      </div>
      <StageScrim />
    </div>
  );
}

/** Low-res flyer capture (~300px wide source): shown as a framed card capped
 * at ~1.6x native size on a studio stage — never stretched full-bleed, and
 * labelled as a low-res capture rather than passed off as a hero photo. */
export function HeroFlyerStage({ vehicle }: { vehicle: Vehicle }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(ellipse 70% 55% at 50% 42%, #1a1d24 0%, #0d0f13 60%, #0A0B0E 100%)",
      }}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-10 lg:left-[30%] lg:pb-24">
        {/* Floor line + soft spotlight pool under the card. */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[22%] h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
          aria-hidden
        />
        <figure className="relative w-[min(86%,480px)]">
          <div className="relative aspect-[300/130] overflow-hidden rounded-2xl border border-white/12 bg-black shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
            <Image
              src={vehicle.thumbnailUrl}
              alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} — flyer capture`}
              fill
              sizes="480px"
              className="object-contain"
            />
          </div>
          <figcaption className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-white/45">
            Low-res flyer capture · full inspection photos on request
          </figcaption>
        </figure>
        <StudioRimLight />
      </div>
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
