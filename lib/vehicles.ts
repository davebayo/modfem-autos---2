import { Vehicle, VehicleStatus } from "./types";
import { isAllowedMediaUrl } from "./store-shared";

export const ANNOUNCEMENTS = [
  "Based in Vaughan, Ontario · Direct Vehicle Sourcing & Shipping to Lagos",
  "Transparent Landed-Cost Breakdowns: Pre-Purchase Inspection, Shipping & Clearing",
];

const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  AVAILABLE: "Available to Source",
  RESERVED: "Reserved for Client",
  IN_TRANSIT: "In Transit to Lagos",
  CLEARING: "Clearing at Port",
  DELIVERED: "Delivered in Nigeria",
};

export function formatVehicleStatus(status: VehicleStatus): string {
  return VEHICLE_STATUS_LABELS[status];
}

/** A vehicle's real lot / inspection photos, in display order: the explicit
 * `photos` list when set, otherwise its inspection gallery plus front/rear
 * images (deduplicated). These back the hero's "Actual Photos" view. */
export function getVehiclePhotos(
  vehicle: Pick<Vehicle, "photos" | "inspectionGallery" | "frontImageUrl" | "rearImageUrl" | "thumbnailUrl">
): string[] {
  // Re-validated at read time too (defence in depth: an admin replaceState
  // could carry arbitrary strings).
  const explicit = (vehicle.photos ?? []).filter(isAllowedMediaUrl);
  if (explicit.length > 0) return explicit;
  const urls = [
    ...(vehicle.inspectionGallery ?? []).map((g) => g.url),
    vehicle.frontImageUrl,
    vehicle.rearImageUrl,
  ].filter(Boolean);
  const unique = [...new Set(urls)];
  return unique.length > 0 ? unique : [vehicle.thumbnailUrl];
}
