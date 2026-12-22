import type { Interchange, Direction, RouteResult, VehicleClassId } from "@407-tolls/core";
import { interchanges as rawInterchanges } from "@/data";

let cachedInterchangeMap: Map<string, Interchange> | null = null;

export function getInterchangeById(id: string): Interchange | undefined {
  if (!cachedInterchangeMap) {
    cachedInterchangeMap = new Map(
      rawInterchanges.map((ic) => [ic.id, ic]),
    );
  }
  return cachedInterchangeMap.get(id);
}

export function buildRouteInput({
  entryId,
  exitId,
  vehicleClassId,
  hasTransponder,
}: {
  entryId: string;
  exitId: string;
  vehicleClassId: VehicleClassId;
  hasTransponder: boolean;
}): RouteResult {
  const entry = getInterchangeById(entryId);
  const exit = getInterchangeById(exitId);

  if (!entry || !exit) {
    return { ok: false, error: "Invalid interchange ID" };
  }

  if (entryId === exitId) {
    return { ok: false, error: "Entry and exit must be different interchanges." };
  }

  const direction: Direction = exit.km > entry.km ? "eastbound" : "westbound";
  const ramps = direction === "eastbound" ? { entry: entry.eastbound, exit: exit.eastbound } : { entry: entry.westbound, exit: exit.westbound };

  if (!ramps.entry.hasOnRamp) {
    return { ok: false, error: entry.note ?? `${entry.name} does not have a ${direction} on-ramp.` };
  }

  if (!ramps.exit.hasOffRamp) {
    return { ok: false, error: exit.note ?? `${exit.name} does not have a ${direction} off-ramp.` };
  }

  return {
    ok: true,
    route: {
      vehicleClassId,
      entryZone: entry.zone,
      exitZone: exit.zone,
      entryKm: entry.km,
      exitKm: exit.km,
      direction,
      hasTransponder,
    },
    entry,
    exit,
  };
}
