import { Vehicle } from "./types";
import { calculateLandedCost, formatNGN } from "./pricing";
import { getVehicleInquiryUrl } from "./site-config";
import { formatVehicleStatus } from "./vehicles";

/** Dwell per slide. The GLA (flagship Lagos pickup unit) anchors the hero at
 * ~2.4x the screen time of every other vehicle. */
export const FLAGSHIP_DWELL_MS = 11_000;
export const STANDARD_DWELL_MS = 4_500;

/**
 * How a vehicle's photo can honestly be shown on the stage:
 * - "plates": the GLA's three pixel-registered day/dusk/night master plates
 *   (with the calibrated headlight optics),
 * - "photo": a real full-resolution photo, shown full-bleed,
 * - "flyer": a low-res flyer capture (~300px wide) — never stretched
 *   full-bleed (the inventory promises "native thumbnail scale"), so it's
 *   presented as a framed card on a studio stage instead.
 */
export type HeroStageMode = "plates" | "photo" | "flyer";

export interface HeroSlide {
  vehicle: Vehicle;
  dwellMs: number;
  mode: HeroStageMode;
  isFlagship: boolean;
}

export function isFlagshipGla(vehicle: Vehicle): boolean {
  return vehicle.make === "Mercedes-Benz" && /\bGLA/i.test(vehicle.model);
}

/** Every inventory vehicle, flagship GLA first, then store order. */
export function buildHeroQueue(vehicles: Vehicle[]): HeroSlide[] {
  const flagship = vehicles.find(isFlagshipGla) ?? vehicles.find((v) => v.isDistressSale);
  const ordered = flagship ? [flagship, ...vehicles.filter((v) => v.id !== flagship.id)] : vehicles;
  return ordered.map((vehicle) => {
    const isFlagship = vehicle.id === flagship?.id;
    return {
      vehicle,
      isFlagship,
      dwellMs: isFlagship ? FLAGSHIP_DWELL_MS : STANDARD_DWELL_MS,
      mode: isFlagship ? "plates" : vehicle.imageResolution === "thumbnail" ? "flyer" : "photo",
    };
  });
}

export interface HeroSpecCell {
  value: string;
  caption: string;
}

/** Everything in the hero that changes with the active vehicle. */
export interface HeroSlideCopy {
  headline: [string, string];
  /** Short mono status chip shown next to the location chip. */
  statusChip: string;
  statusTone: "distress" | "neutral";
  locationChip: string;
  description: string;
  verifiedTitle: string;
  verifiedTag: string;
  locationLabel: string;
  priceLabel: string;
  specs: [HeroSpecCell, HeroSpecCell, HeroSpecCell];
  claimUrl: string;
  claimLabel: string;
}

/** Compact location for the narrow chips (the 30%-wide desktop pillar). */
function shortLocation(location: string): string {
  if (/lagos/i.test(location)) return "Lagos Pickup";
  if (/ontario/i.test(location)) return "Ontario";
  return location.split(",")[0];
}

/** Pricing goes through lib/pricing (never re-derived here): the GLA's
 * distress-sale branch returns its flat Lagos price; everything else is the
 * full itemized landed cost at the live FX rate (RoRo → Tin Can Island). */
export function getHeroSlideCopy(slide: HeroSlide, fxRate: number): HeroSlideCopy {
  const { vehicle, isFlagship } = slide;
  const totalNGN = calculateLandedCost(vehicle, {
    shippingMethod: "RoRo",
    destinationPort: "Tin Can Island",
    exchangeRateCadToNgn: fxRate,
  }).totalNGN;
  const price = formatNGN(totalNGN);
  const fullName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const estimate = vehicle.isSampleEstimate === true;

  if (isFlagship) {
    const v = vehicle.verifiedSpecs;
    return {
      headline: ["GLA250 4MATIC.", "Lagos Distress."],
      statusChip: "Distress Sale",
      statusTone: "distress",
      locationChip: "Lagos Pickup",
      description:
        "2016 Model physically cleared and ready for immediate inspection and pickup in Lagos. 2.0L Turbo (211 HP), 7G-DCT 4MATIC AWD, Panoramic Sunroof & Full Leather.",
      verifiedTitle: "VREG & VIN Verified",
      verifiedTag: "[CLEARED]",
      locationLabel: "Lagos Pickup",
      priceLabel: `${price} Flat`,
      specs: [
        { value: v ? `2.0L / ${v.horsepower}` : "2.0L / 211 HP", caption: "Turbocharged Inline-4" },
        { value: "7G-DCT AWD", caption: "4MATIC Dual-Clutch" },
        { value: price, caption: "Distress Price (Lagos)" },
      ],
      claimUrl: getVehicleInquiryUrl(fullName, price),
      claimLabel: `Claim this ${vehicle.model} on WhatsApp`,
    };
  }

  const status = formatVehicleStatus(vehicle.status);
  return {
    headline: [`${vehicle.year} ${vehicle.make}`, `${vehicle.model}.`],
    statusChip: status,
    statusTone: "neutral",
    locationChip: shortLocation(vehicle.location),
    description: `${vehicle.specs.engine}, ${vehicle.specs.drivetrain}, ${vehicle.specs.mileageKm.toLocaleString("en-CA")} km. Sourced in ${vehicle.location} — ${estimate ? "indicative" : "itemised"} landed cost to Tin Can Island, Lagos.`,
    verifiedTitle: estimate ? "Indicative Estimate" : "VIN on File",
    verifiedTag: estimate ? "[VERIFY]" : `[…${vehicle.vin.slice(-6)}]`,
    locationLabel: shortLocation(vehicle.location),
    priceLabel: `${price} ${estimate ? "Est." : "Landed"}`,
    specs: [
      { value: vehicle.specs.engine, caption: "Engine" },
      { value: vehicle.specs.drivetrain, caption: `${vehicle.specs.mileageKm.toLocaleString("en-CA")} km` },
      { value: price, caption: estimate ? "Est. Landed (Lagos)" : "Landed (Lagos)" },
    ],
    claimUrl: getVehicleInquiryUrl(fullName, price),
    claimLabel: `Ask about the ${vehicle.year} ${vehicle.make} ${vehicle.model} on WhatsApp`,
  };
}
