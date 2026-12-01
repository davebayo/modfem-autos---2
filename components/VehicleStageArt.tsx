import type { CSSProperties, ReactNode } from "react";
import { PersonaEffect, Vehicle } from "@/lib/types";

/**
 * Per-vehicle Studio View atmospheres: lightweight, CSS-only ambient layers
 * tailored to each persona render's world. Every layer is aria-hidden and
 * pointer-events-none; motion runs on transform/opacity keyframes
 * (`.persona-*` in app/globals.css), which all switch off under
 * prefers-reduced-motion, leaving the static light in place.
 *
 * The persona renders share the GLA master plates' 2752×1536 frame, so the
 * photo-anchored effects (sun, horizon, streetlamps, fog bank) render inside
 * an "image-space" layer that reproduces `object-cover object-center`
 * geometry (`max(100cqw, 100cqh × ratio)`, centred): a percentage there is a
 * percentage of the PHOTO, so the light stays on its feature at 375px phones
 * and 16:10 desktops alike.
 */

const RENDER_W = 2752;
const RENDER_H = 1536;

export function resolvePersonaEffect(vehicle: Vehicle): PersonaEffect {
  return vehicle.personaEffect ?? "studio-rim";
}

/** Clean dark-arena rim glow: cool edge kickers and a soft top key light.
 * The default for any vehicle without a tailored atmosphere, and the light
 * on the photo-free dark-stage fallback card. */
export function StudioRimLight() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 mix-blend-screen"
      style={{
        background:
          "radial-gradient(ellipse 60% 45% at 50% 0%, rgba(220,232,255,0.16), transparent 70%), radial-gradient(ellipse 30% 60% at 0% 55%, rgba(170,200,255,0.12), transparent 70%), radial-gradient(ellipse 30% 60% at 100% 55%, rgba(170,200,255,0.12), transparent 70%)",
      }}
    />
  );
}

/** `studio-rim` over an actual render: the same rim glow plus a slow
 * slate-blue coastal shimmer along the sea horizon and a soft Jewel Eye LED
 * reflection pooled on the wet asphalt under the front lamps. Anchored to the
 * MDX coastal plate (2752×1536: horizon y ≈ 23%, front-left Jewel Eye
 * cluster ≈ (30%, 61%)); on another render the shimmer still reads as a
 * horizon/sky light and the pool as generic wet-ground spill. The photo-free
 * dark-stage card uses plain <StudioRimLight> instead. */
function StudioRimRender() {
  return (
    <>
      <StudioRimLight />
      <ImageSpace>
        {/* Slate-blue shimmer gliding along the sea horizon */}
        <div className="absolute inset-x-0 overflow-hidden" style={{ top: "17%", height: "12%" }}>
          <div
            className="persona-anim persona-pan absolute inset-y-0 left-0 w-1/2"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(140,170,215,0.14) 40%, rgba(185,205,235,0.22) 50%, rgba(140,170,215,0.14) 60%, transparent)",
              maskImage: "linear-gradient(180deg, transparent, #000 45%, #000 55%, transparent)",
              WebkitMaskImage: "linear-gradient(180deg, transparent, #000 45%, #000 55%, transparent)",
              filter: "blur(6px)",
              ...timing(20, 6),
            }}
          />
        </div>
        {/* Jewel Eye LED glow on the lens */}
        <div
          className="persona-anim persona-breathe"
          style={at(30, 61, 7, {
            aspectRatio: "2 / 1",
            background: "radial-gradient(ellipse at center, rgba(235,244,255,0.30), rgba(190,215,255,0.08) 50%, transparent 72%)",
            filter: "blur(3px)",
            ...timing(6, 1),
          })}
        />
        {/* Its reflection smeared down the wet asphalt ahead of the bumper */}
        <div
          className="persona-anim persona-breathe"
          style={at(29, 84, 14, {
            aspectRatio: "1 / 1.4",
            background:
              "radial-gradient(ellipse 45% 50% at 50% 50%, rgba(225,238,255,0.17), rgba(170,195,235,0.06) 55%, transparent 75%), linear-gradient(90deg, transparent 44%, rgba(230,240,255,0.10) 50%, transparent 56%)",
            filter: "blur(6px)",
            ...timing(8, 3),
          })}
        />
      </ImageSpace>
    </>
  );
}

/** Image-space layer (see module comment). */
function ImageSpace({ children, blend = true }: { children: ReactNode; blend?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden [container-type:size] ${
        blend ? "mix-blend-screen" : ""
      }`}
    >
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: `max(100cqw, calc(100cqh * ${RENDER_W / RENDER_H}))`,
          aspectRatio: `${RENDER_W} / ${RENDER_H}`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** A box centred on a photo-space point, sized as % of the photo's width. */
function at(xPct: number, yPct: number, widthPct: number, extra: CSSProperties = {}): CSSProperties {
  return {
    position: "absolute",
    left: `${xPct}%`,
    top: `${yPct}%`,
    width: `${widthPct}%`,
    translate: "-50% -50%",
    ...extra,
  };
}

/** Per-instance keyframe timing (negative delay = start mid-cycle, so the
 * stage never opens on an empty/synchronised frame). */
const timing = (duration: number, delay: number): CSSProperties => ({
  animationDuration: `${duration}s`,
  animationDelay: `${-delay}s`,
});

// ---------------------------------------------------------------------------
// gla-rain — fine rain streaks over the flagship's rain-swept plates (its
// headlight haze / asphalt spill comes from <PlateLighting>).
// ---------------------------------------------------------------------------

function RainLayer({ period, dash, spacing, opacity, duration }: {
  period: number;
  dash: number;
  spacing: number;
  opacity: number;
  duration: number;
}) {
  return (
    <div
      className="persona-anim persona-rain absolute inset-x-0"
      style={
        {
          top: `-${period * 2}px`,
          height: `calc(100% + ${period * 2}px)`,
          "--rain-shift": `${period * 2}px`,
          opacity,
          backgroundImage: `repeating-linear-gradient(90deg, transparent 0 ${spacing - 1}px, rgba(220,232,255,0.55) ${spacing - 1}px ${spacing}px)`,
          maskImage: `repeating-linear-gradient(180deg, #000 0 ${dash}px, transparent ${dash}px ${period}px)`,
          WebkitMaskImage: `repeating-linear-gradient(180deg, #000 0 ${dash}px, transparent ${dash}px ${period}px)`,
          ...timing(duration, 0),
        } as CSSProperties
      }
    />
  );
}

function GlaRain() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen">
      <div className="absolute -inset-[15%] rotate-[9deg]">
        <RainLayer period={130} dash={34} spacing={29} opacity={0.22} duration={0.75} />
        <RainLayer period={170} dash={22} spacing={47} opacity={0.14} duration={1.15} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// canyon-sun — Kia Sportage, golden canyon. Sun core at (27%, 8%).
// ---------------------------------------------------------------------------

const SUN = { x: 27, y: 8 };
const MOTES: { x: number; y: number; size: number; tint: string; dx: string; dy: string; d: number; o: number }[] = [
  { x: 31, y: 22, size: 0.5, tint: "255,226,170", dx: "2.5cqw", dy: "3cqw", d: 15, o: 0.9 },
  { x: 38, y: 30, size: 0.35, tint: "190,225,255", dx: "3cqw", dy: "2cqw", d: 12, o: 0.8 },
  { x: 45, y: 18, size: 0.42, tint: "255,205,240", dx: "2cqw", dy: "3.5cqw", d: 17, o: 0.75 },
  { x: 52, y: 36, size: 0.3, tint: "255,236,190", dx: "3.5cqw", dy: "1.5cqw", d: 13, o: 0.85 },
  { x: 24, y: 34, size: 0.38, tint: "200,255,225", dx: "1.5cqw", dy: "3cqw", d: 16, o: 0.7 },
  { x: 58, y: 24, size: 0.28, tint: "255,226,170", dx: "2.5cqw", dy: "2.5cqw", d: 11, o: 0.8 },
  { x: 18, y: 20, size: 0.45, tint: "255,214,160", dx: "2cqw", dy: "2.5cqw", d: 18, o: 0.65 },
  { x: 64, y: 40, size: 0.34, tint: "210,215,255", dx: "3cqw", dy: "2cqw", d: 14, o: 0.7 },
];

function CanyonSun() {
  return (
    <ImageSpace>
      {/* Warm sun bloom */}
      <div
        className="persona-anim persona-breathe"
        style={at(SUN.x, SUN.y, 46, {
          aspectRatio: "1",
          background: "radial-gradient(circle, rgba(255,226,170,0.34) 0%, rgba(255,196,120,0.12) 32%, transparent 62%)",
          ...timing(9, 2),
        })}
      />
      {/* Sunbeam fan: a soft repeating conic, faded out radially, swaying a
          couple of degrees around the sun core. */}
      <div
        className="persona-anim persona-sway"
        style={at(SUN.x, SUN.y, 150, {
          aspectRatio: "1",
          transformOrigin: "50% 50%",
          background:
            "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,222,160,0) 0deg, rgba(255,222,160,0.13) 2.5deg, rgba(255,222,160,0) 6deg, rgba(255,222,160,0) 14deg)",
          maskImage: "radial-gradient(circle, #000 0%, rgba(0,0,0,0.5) 22%, transparent 48%)",
          WebkitMaskImage: "radial-gradient(circle, #000 0%, rgba(0,0,0,0.5) 22%, transparent 48%)",
          filter: "blur(2px)",
          ...timing(14, 4),
        })}
      />
      {/* Prism dust motes drifting down the shafts */}
      {MOTES.map((m, i) => (
        <div
          key={i}
          className="persona-anim persona-mote"
          style={
            {
              ...at(m.x, m.y, m.size, {
                aspectRatio: "1",
                borderRadius: "9999px",
                background: `radial-gradient(circle, rgba(${m.tint},1) 0%, rgba(${m.tint},0.35) 45%, transparent 72%)`,
                filter: "blur(0.6px)",
                ...timing(m.d, (i * 2.3) % m.d),
              }),
              "--mote-dx": m.dx,
              "--mote-dy": m.dy,
              "--mote-o": m.o,
            } as CSSProperties
          }
        />
      ))}
    </ImageSpace>
  );
}

// ---------------------------------------------------------------------------
// bridge-bokeh — Lexus RX, midnight bridge. Skyline/horizon band y ≈ 31–37%.
// ---------------------------------------------------------------------------

const SKYLINE_BOKEH = [
  { x: 9, y: 34, c: "150,215,255" },
  { x: 21, y: 33, c: "120,235,255" },
  { x: 32, y: 34.5, c: "255,210,170" },
  { x: 47, y: 35, c: "170,225,255" },
  { x: 61, y: 34, c: "130,240,240" },
  { x: 74, y: 35.5, c: "255,220,180" },
  { x: 87, y: 33.5, c: "190,220,255" },
];

function BridgeBokeh() {
  return (
    <ImageSpace>
      {/* Cool horizon glow */}
      <div
        className="absolute inset-x-0"
        style={{
          top: "26%",
          height: "16%",
          background: "linear-gradient(180deg, transparent, rgba(150,205,255,0.10) 50%, transparent)",
        }}
      />
      {/* Silver-cyan shimmer gliding along the horizon */}
      <div className="absolute inset-x-0 overflow-hidden" style={{ top: "29%", height: "10%" }}>
        <div
          className="persona-anim persona-pan absolute inset-y-0 left-0 w-1/2"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(190,230,255,0.16) 40%, rgba(225,245,255,0.26) 50%, rgba(190,230,255,0.16) 60%, transparent)",
            maskImage: "linear-gradient(180deg, transparent, #000 45%, #000 55%, transparent)",
            WebkitMaskImage: "linear-gradient(180deg, transparent, #000 45%, #000 55%, transparent)",
            filter: "blur(6px)",
            ...timing(16, 5),
          }}
        />
      </div>
      {/* Skyline bokeh, twinkling out of phase */}
      {SKYLINE_BOKEH.map((b, i) => (
        <div
          key={i}
          className="persona-anim persona-twinkle"
          style={at(b.x, b.y, 2.2, {
            aspectRatio: "1",
            borderRadius: "9999px",
            background: `radial-gradient(circle, rgba(${b.c},0.55) 0%, rgba(${b.c},0.18) 45%, transparent 70%)`,
            ...timing(5 + (i % 3) * 1.6, i * 1.3),
          })}
        />
      ))}
      {/* Water shimmer below the skyline */}
      <div className="absolute overflow-hidden" style={{ left: 0, width: "70%", top: "38%", height: "12%" }}>
        <div
          className="persona-anim persona-pan absolute inset-y-0 left-0 w-1/2"
          style={{
            background:
              "repeating-linear-gradient(180deg, rgba(170,220,255,0.10) 0 2px, transparent 2px 7px)",
            maskImage: "radial-gradient(ellipse at center, #000, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, #000, transparent 70%)",
            ...timing(22, 9),
          }}
        />
      </div>
      {/* Headlight spill on the wet asphalt */}
      <div
        className="persona-anim persona-breathe"
        style={at(43, 82, 16, {
          aspectRatio: "1 / 1.6",
          background: "radial-gradient(ellipse at center, rgba(255,232,195,0.16), transparent 65%)",
          filter: "blur(8px)",
          ...timing(7, 1),
        })}
      />
    </ImageSpace>
  );
}

// ---------------------------------------------------------------------------
// boulevard-streaks — Camry SE, urban night. Lamps at (47,21), (82,16), (88,23).
// ---------------------------------------------------------------------------

const STREETLAMPS = [
  { x: 47, y: 21, w: 9 },
  { x: 82, y: 16, w: 8 },
  { x: 88, y: 23, w: 5 },
];

function BoulevardStreaks() {
  return (
    <ImageSpace>
      {STREETLAMPS.map((l, i) => (
        <div
          key={i}
          className="persona-anim persona-breathe"
          style={at(l.x, l.y, l.w, {
            aspectRatio: "1",
            background: "radial-gradient(circle, rgba(255,236,200,0.30) 0%, rgba(255,190,110,0.10) 40%, transparent 68%)",
            ...timing(6 + i, i * 2),
          })}
        />
      ))}
      {/* Overhead lamp reflection gliding across the body and windscreen, as
          if the car were passing under the next streetlamp. */}
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{
          top: "26%",
          height: "56%",
          maskImage: "linear-gradient(180deg, transparent, #000 25%, #000 70%, transparent)",
          WebkitMaskImage: "linear-gradient(180deg, transparent, #000 25%, #000 70%, transparent)",
        }}
      >
        <div
          className="persona-anim persona-glide absolute inset-y-0 left-0 w-[18%] -skew-x-[18deg]"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(255,196,120,0.09) 30%, rgba(255,240,215,0.15) 50%, rgba(255,196,120,0.09) 70%, transparent)",
            filter: "blur(4px)",
            ...timing(8, 3),
          }}
        />
      </div>
      {/* Faint amber glints sliding along the wet road */}
      {[
        { y: 86, w: 22, d: 5.5 },
        { y: 92, w: 30, d: 7 },
        { y: 97, w: 18, d: 6.2 },
      ].map((s, i) => (
        <div
          key={i}
          className="persona-anim persona-streak absolute left-[40%] h-[0.5%] rounded-full"
          style={{
            top: `${s.y}%`,
            width: `${s.w}%`,
            background: "linear-gradient(90deg, transparent, rgba(255,200,130,0.22), rgba(255,240,220,0.18), transparent)",
            filter: "blur(1.5px)",
            ...timing(s.d, i * 1.9),
          }}
        />
      ))}
    </ImageSpace>
  );
}

// ---------------------------------------------------------------------------
// highland-mist — Venza, highland plateau. Fog banks across the lower
// foreground and the mid valley; drawn with normal blending (fog occludes).
// ---------------------------------------------------------------------------

const WISPS = [
  { x: 30, y: 46, w: 80, h: 16, o: 0.16, d: 34, delay: 6 },
  { x: 78, y: 52, w: 70, h: 14, o: 0.14, d: 40, delay: 18 },
  { x: 22, y: 86, w: 90, h: 22, o: 0.2, d: 28, delay: 3 },
  { x: 80, y: 94, w: 85, h: 20, o: 0.18, d: 36, delay: 14 },
];

function HighlandMist() {
  return (
    <ImageSpace blend={false}>
      {WISPS.map((w, i) => (
        <div
          key={i}
          className="persona-anim persona-mist"
          style={at(w.x, w.y, w.w, {
            height: `${w.h}%`,
            opacity: w.o,
            background: "radial-gradient(ellipse at center, rgba(228,234,240,1) 0%, rgba(228,234,240,0.45) 40%, transparent 70%)",
            filter: "blur(12px)",
            ...timing(w.d, w.delay),
          })}
        />
      ))}
    </ImageSpace>
  );
}

// ---------------------------------------------------------------------------
// meadow-breeze — Venza, daylight meadow pavilion. Key light from the upper
// right (no sun disk in frame); sky band y ≈ 0–40%, car x ≈ 32–65% /
// y ≈ 35–66%, foreground grass y ≈ 66–100%.
// ---------------------------------------------------------------------------

const CLOUD_SHIMMERS = [
  { x: 40, y: 9, w: 70, h: 10, d: 44, delay: 8 },
  { x: 70, y: 22, w: 60, h: 9, d: 52, delay: 24 },
];
// Kept in the lit grass band (y ≈ 66–80%): lower down, the stage's bottom
// legibility scrim darkens the grass and glints read as grey specks.
const GRASS_GLINTS = [
  { x: 8, y: 74, s: 0.8 },
  { x: 18, y: 79, s: 0.6 },
  { x: 27, y: 70, s: 0.55 },
  { x: 38, y: 77, s: 0.7 },
  { x: 62, y: 79, s: 0.65 },
  { x: 71, y: 69, s: 0.55 },
  { x: 82, y: 76, s: 0.8 },
  { x: 93, y: 71, s: 0.6 },
];

function MeadowBreeze() {
  return (
    <ImageSpace>
      {/* Soft daylight glow from the upper right, just out of frame */}
      <div
        className="persona-anim persona-breathe"
        style={at(88, -4, 60, {
          aspectRatio: "1",
          background:
            "radial-gradient(circle, rgba(255,246,220,0.30) 0%, rgba(255,236,200,0.10) 35%, transparent 62%)",
          ...timing(10, 3),
        })}
      />
      {/* High-altitude cloud shimmer drifting slowly across the sky */}
      {CLOUD_SHIMMERS.map((c, i) => (
        <div
          key={i}
          className="persona-anim persona-mist"
          style={at(c.x, c.y, c.w, {
            height: `${c.h}%`,
            background:
              "radial-gradient(ellipse at center, rgba(255,255,255,0.16) 0%, rgba(235,244,255,0.06) 45%, transparent 70%)",
            filter: "blur(10px)",
            ...timing(c.d, c.delay),
          })}
        />
      ))}
      {/* Sunlit sheen across the hood */}
      <div
        className="persona-anim persona-breathe"
        style={at(51, 47, 14, {
          aspectRatio: "3 / 1",
          background: "radial-gradient(ellipse at center, rgba(255,244,215,0.16), transparent 70%)",
          filter: "blur(4px)",
          ...timing(7, 2),
        })}
      />
      {/* Warm glints catching the foreground grass, out of phase */}
      {GRASS_GLINTS.map((g, i) => (
        <div
          key={i}
          className="persona-anim persona-twinkle"
          style={at(g.x, g.y, g.s, {
            aspectRatio: "1",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(255,246,210,0.7) 0%, rgba(255,230,170,0.2) 45%, transparent 72%)",
            filter: "blur(0.6px)",
            ...timing(3.5 + (i % 4) * 0.9, i * 0.8),
          })}
        />
      ))}
    </ImageSpace>
  );
}

/** The ambient atmosphere layered over one Studio View render (only mounted
 * on top of an actual render or the GLA plates; the no-render fallback card
 * draws its own plain rim light). */
export function VehicleStageArt({ effect }: { effect: PersonaEffect }) {
  switch (effect) {
    case "gla-rain":
      return <GlaRain />;
    case "canyon-sun":
      return <CanyonSun />;
    case "bridge-bokeh":
      return <BridgeBokeh />;
    case "boulevard-streaks":
      return <BoulevardStreaks />;
    case "highland-mist":
      return <HighlandMist />;
    case "meadow-breeze":
      return <MeadowBreeze />;
    case "studio-rim":
    default:
      return <StudioRimRender />;
  }
}
