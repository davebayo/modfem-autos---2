import type { CSSProperties } from "react";
import { AtmospherePreset, getHeroPlate } from "@/lib/use-atmosphere";

const TRANSITION = "transition-opacity duration-1000 ease-out";

// ---------------------------------------------------------------------------
// Plate geometry
// ---------------------------------------------------------------------------

/** Frame of the three pixel-registered hero plates
 * (public/images/hero/gla-{day,dusk,night}-plate.jpg). The files ship at
 * 2400×1340, the same aspect as this 2752×1536 master frame; only the ratio
 * matters to the image-space geometry. */
const PLATE_W = 2752;
const PLATE_H = 1536;

// Anchor points measured on the plates themselves, as % of the PHOTO (not of
// whatever box it's displayed in). They're consumed inside <PlateLighting>'s
// image-space layer, which reproduces `object-cover` geometry, so they stay on
// the lamps at every viewport aspect ratio.
const LEFT_LAMP = { xPct: 39.3, yPct: 50.4 }; // projector core, driver-side housing (x 38.3–40.5%)
const RIGHT_LAMP = { xPct: 55.4, yPct: 50.6 }; // projector core, passenger-side housing (x 54.3–58.3%)
// Centre of the lit asphalt in front of the bumper (the night plate's own
// road reflection spans roughly x 40–62%, y 75–92%).
const ROAD_POOL = { xPct: 50, yPct: 80 };
// Representative village-rooftop light positions along the horizon band — an
// approximation (this overlay never samples the photo's pixels), spread
// across the width while leaving the car itself clear.
const VILLAGE_LIGHTS = [
  { xPct: 9, yPct: 44 },
  { xPct: 21, yPct: 47 },
  { xPct: 32, yPct: 45 },
  { xPct: 73, yPct: 43 },
  { xPct: 84, yPct: 46 },
  { xPct: 92, yPct: 44 },
];

/** Absolutely positions a box centred on an anchor point, sized as a % of the
 * photo's width (height follows `aspect` unless given explicitly). */
function at(
  anchor: { xPct: number; yPct: number },
  widthPct: number,
  extra: CSSProperties = {}
): CSSProperties {
  return {
    position: "absolute",
    left: `${anchor.xPct}%`,
    top: `${anchor.yPct}%`,
    width: `${widthPct}%`,
    transform: "translate(-50%, -50%)",
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// Full-frame grades (not anchored to anything in the photo)
// ---------------------------------------------------------------------------

/** Per-plate colour grading over the whole stage: crisp daylight bloom, warm
 * dusk rim light, or blue-hour night grading. Renders above the legibility
 * scrim; anything that must line up with a feature IN the photo (lamps, road,
 * village lights) lives in <PlateLighting> instead. */
export function CinematicAtmosphere({ preset }: { preset: AtmospherePreset }) {
  const activePlate = getHeroPlate(preset);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className={`absolute inset-0 ${TRANSITION}`}
        style={{
          opacity: activePlate === "day" ? 1 : 0,
          background:
            "radial-gradient(circle at 18% 10%, rgba(255,250,235,0.26), transparent 42%), radial-gradient(ellipse at center, transparent 55%, rgba(10,12,16,0.14) 100%)",
        }}
      />
      <div
        className={`absolute inset-0 ${TRANSITION}`}
        style={{
          opacity: activePlate === "dusk" ? 1 : 0,
          background:
            "linear-gradient(180deg, rgba(255,175,95,0.28) 0%, rgba(255,175,95,0.1) 18%, transparent 36%)",
        }}
      />
      <div
        className={`absolute inset-0 ${TRANSITION}`}
        style={{
          opacity: activePlate === "night" ? 1 : 0,
          background:
            "linear-gradient(180deg, rgba(10,18,42,0.22), rgba(10,18,42,0.08) 45%, rgba(10,18,42,0.2))",
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Photo-anchored lighting
// ---------------------------------------------------------------------------

/** Night high-beam optics — three soft layers, no hard edges anywhere:
 * 1. projector hotspots + faint anamorphic streaks pinned to each lens,
 * 2. blurred volumetric haze thrown forward/outward along the car's heading,
 * 3. a perspective-flattened light pool on the asphalt ahead of the bumper. */
function NightHeadlights() {
  const lamps = [
    { lamp: LEFT_LAMP, core: 3.2, haze: { w: 15, h: 40, rotate: 11 } },
    { lamp: RIGHT_LAMP, core: 3.8, haze: { w: 17, h: 42, rotate: -7 } },
  ];

  return (
    <>
      {/* Layer 3 — asphalt ground spill (drawn first, under the beams). */}
      <div
        style={at(ROAD_POOL, 52, {
          height: "26%",
          background:
            "radial-gradient(ellipse at 50% 38%, rgba(255,247,232,1) 0%, rgba(255,241,218,0.5) 34%, rgba(255,240,214,0.14) 56%, transparent 72%)",
          transform: "translate(-50%, -50%) perspective(40cqw) rotateX(58deg)",
          filter: "blur(1.2cqw)",
          opacity: 0.35,
        })}
      />

      {/* Layer 2 — volumetric haze, anchored at each lens and swung forward
          (left beam outward-left, right beam outward-right). */}
      {lamps.map(({ lamp, haze }) => (
        <div
          key={`haze-${lamp.xPct}`}
          style={{
            position: "absolute",
            left: `${lamp.xPct}%`,
            top: `${lamp.yPct}%`,
            width: `${haze.w}%`,
            height: `${haze.h}%`,
            transform: `translateX(-50%) rotate(${haze.rotate}deg)`,
            transformOrigin: "50% 0%",
            background:
              "radial-gradient(ellipse 50% 100% at 50% 0%, rgba(230,240,255,1) 0%, rgba(228,239,255,0.5) 34%, rgba(226,238,255,0.15) 60%, transparent 80%)",
            filter: "blur(1.8cqw)",
            opacity: 0.22,
          }}
        />
      ))}

      {/* Layer 1 — projector lens hotspots: a wide cool bloom, a tight
          white-hot core, and a faint horizontal anamorphic streak. */}
      {lamps.map(({ lamp, core }) => (
        <div key={`lens-${lamp.xPct}`}>
          <div
            style={at(lamp, core * 3, {
              aspectRatio: "1",
              background:
                "radial-gradient(circle, rgba(210,232,255,0.38) 0%, rgba(210,232,255,0.12) 40%, transparent 70%)",
              filter: "blur(0.6cqw)",
            })}
          />
          <div
            style={at(lamp, core, {
              aspectRatio: "1",
              background:
                "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.8) 18%, rgba(210,232,255,0.4) 45%, transparent 72%)",
            })}
          />
          <div
            style={at(lamp, 18, {
              height: "0.55%",
              minHeight: "2px",
              background:
                "linear-gradient(90deg, transparent, rgba(200,226,255,0.85) 45%, rgba(255,255,255,0.95) 50%, rgba(200,226,255,0.85) 55%, transparent)",
              filter: "blur(2px)",
              opacity: 0.25,
            })}
          />
        </div>
      ))}

      {VILLAGE_LIGHTS.map((light, index) => (
        <div
          key={`village-light-${light.xPct}-${light.yPct}`}
          className="animate-pulse rounded-full bg-amber-200/80 blur-[1px]"
          style={at(light, 0.35, {
            aspectRatio: "1",
            minWidth: "4px",
            animationDelay: `${index * 0.4}s`,
            animationDuration: "3s",
          })}
        />
      ))}
    </>
  );
}

/** Dusk: lit LED daytime-running-light strips with a soft warm halo. */
function DuskRunningLights() {
  return (
    <>
      {[LEFT_LAMP, RIGHT_LAMP].map((lamp) => (
        <div key={`drl-${lamp.xPct}`}>
          <div
            style={at(lamp, 5, {
              height: "3.4%",
              borderRadius: "9999px",
              background: "radial-gradient(ellipse, rgba(255,220,170,0.32), transparent 70%)",
              filter: "blur(0.4cqw)",
            })}
          />
          <div
            className="rounded-full bg-amber-200/70 blur-[3px]"
            style={at(lamp, 2.6, { height: "0.7%", minHeight: "3px" })}
          />
        </div>
      ))}
    </>
  );
}

/**
 * Lighting that must sit ON features of the photo (headlights, road, village).
 *
 * Renders an "image-space" layer that reproduces next/image's
 * `object-cover object-center` geometry exactly: the photo's aspect ratio,
 * scaled to cover the container (`max(100cqw, 100cqh × ratio)` via container
 * query units) and centred. A percentage inside that layer is therefore a
 * percentage of the photo at any viewport aspect — 4:3 phones and 16:10
 * desktops alike — so the beams never drift off the lenses on resize.
 *
 * Mount it inside wrappers carrying the same transforms as the photo (scroll
 * zoom + arrival motion) so it tracks those too. The caller applies
 * `mix-blend-screen` on the outermost wrapper: blending only reaches the
 * photo from the element whose stacking context sits directly on it.
 */
export function PlateLighting({ preset }: { preset: AtmospherePreset }) {
  const activePlate = getHeroPlate(preset);
  const ratio = PLATE_W / PLATE_H;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]">
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: `max(100cqw, calc(100cqh * ${ratio}))`,
          aspectRatio: `${PLATE_W} / ${PLATE_H}`,
        }}
      >
        <div className={`absolute inset-0 ${TRANSITION}`} style={{ opacity: activePlate === "night" ? 1 : 0 }}>
          <NightHeadlights />
        </div>
        <div className={`absolute inset-0 ${TRANSITION}`} style={{ opacity: activePlate === "dusk" ? 1 : 0 }}>
          <DuskRunningLights />
        </div>
      </div>
    </div>
  );
}
