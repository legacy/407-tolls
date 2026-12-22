import type { Interchange, TripType } from "@407-tolls/core";
import { interchanges } from "@/data";
import { getInterchangeById, resolveInterchangeRoute } from "./load-toll-points";
import type { RampIssue } from "./quote-input-failure";

export function findReplacementRamp(entryId: string, exitId: string, { field, direction }: RampIssue, tripType?: TripType) {
  const original = getInterchangeById(field === "entry" ? entryId : exitId);
  if (!original) return undefined;

  let closest: Interchange | undefined;
  let bestDistance = Infinity;
  for (const interchange of interchanges) {
    const distance = Math.abs(interchange.km - original.km);
    if (distance >= bestDistance) continue;
    const candidateEntry = field === "entry" ? interchange.id : entryId;
    const candidateExit = field === "exit" ? interchange.id : exitId;
    const route = resolveInterchangeRoute(candidateEntry, candidateExit);
    if (!route.ok || route.direction !== direction) continue;
    if (tripType === "round_trip" && !resolveInterchangeRoute(candidateExit, candidateEntry).ok) continue;
    closest = interchange;
    bestDistance = distance;
  }
  return closest;
}
