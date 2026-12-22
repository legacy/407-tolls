import type { Zone } from "../types";
import { getZoneDistanceKm, getDistanceInZone } from "./zone-distances";

/**
 * Estimate the distance traveled in each toll zone between two interchanges.
 *
 * Zone boundaries use the per-zone distances from the 407 ETR toll API's
 * QEW-to-Brock response. Interchange kilometre markers are built from distances
 * between interchanges in saved responses from the same API.
 *
 * The entry and exit zones use the portion between the relevant markers.
 * Each intermediate zone contributes its full length.
 */
export function computeZoneDistances({
  entryZone,
  exitZone,
  entryKm,
  exitKm,
}: {
  entryZone: Zone;
  exitZone: Zone;
  entryKm: number;
  exitKm: number;
}): Array<{ zone: Zone; distanceKm: number }> {
  // Normalize to west→east order so the logic works for both EB and WB trips
  const westZone = Math.min(entryZone, exitZone);
  const eastZone = Math.max(entryZone, exitZone);
  const westKm = Math.min(entryKm, exitKm);
  const eastKm = Math.max(entryKm, exitKm);
  const zoneCount = eastZone - westZone + 1;

  const result: Array<{ zone: Zone; distanceKm: number }> = [];

  for (let i = 0; i < zoneCount; i++) {
    const zone = (westZone + i) as Zone;
    let distanceKm: number;

    if (zoneCount === 1) {
      // Same zone: distance between the two interchanges
      distanceKm = getDistanceInZone({ zone, fromKm: westKm, toKm: eastKm });
    } else if (i === 0) {
      // Entry zone: from on-ramp to the eastern edge of this zone
      distanceKm = getDistanceInZone({ zone, fromKm: westKm, toKm: "end" });
    } else if (i === zoneCount - 1) {
      // Exit zone: from the western edge of this zone to the off-ramp
      distanceKm = getDistanceInZone({ zone, fromKm: "start", toKm: eastKm });
    } else {
      // Middle zone: fully traversed
      distanceKm = getZoneDistanceKm(zone);
    }

    if (distanceKm > 0) {
      result.push({ zone, distanceKm });
    }
  }

  return result;
}
