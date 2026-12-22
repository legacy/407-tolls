import { isUnavailableInterchangePair, type Interchange, type Direction, type RouteResult, type VehicleClassId } from "@407-tolls/core";
import { interchanges as rawInterchanges } from "@/data";
import { quoteInputFailure } from "./quote-input-failure";

let cachedInterchangeMap: Map<string, Interchange> | null = null;

export function getInterchangeById(id: string): Interchange | undefined {
  if (!cachedInterchangeMap) {
    cachedInterchangeMap = new Map(
      rawInterchanges.map((ic) => [ic.id, ic]),
    );
  }
  return cachedInterchangeMap.get(id);
}

export function resolveInterchangeRoute(entryId: string, exitId: string) {
  const entry = getInterchangeById(entryId);
  const exit = getInterchangeById(exitId);

  if (!entry || !exit) {
    return quoteInputFailure("Invalid interchange ID");
  }

  if (entryId === exitId) {
    return quoteInputFailure("Entry and exit must be different interchanges.");
  }

  const direction: Direction = exit.km > entry.km ? "eastbound" : "westbound";
  const ramps = direction === "eastbound" ? { entry: entry.eastbound, exit: exit.eastbound } : { entry: entry.westbound, exit: exit.westbound };

  if (!ramps.entry.hasOnRamp) {
    return quoteInputFailure(`You can’t enter Highway 407 ${direction} at ${entry.name}.`, { field: "entry", direction });
  }

  if (!ramps.exit.hasOffRamp) {
    return quoteInputFailure(`You can’t exit Highway 407 ${direction} at ${exit.name}.`, { field: "exit", direction });
  }

  if (isUnavailableInterchangePair(entry.id, exit.id)) {
    return quoteInputFailure(
      `407 ETR shows no route from ${entry.name} to ${exit.name}. Try a different entrance or exit.`,
    );
  }

  return { ok: true, entry, exit, direction } as const;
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
}) {
  const selection = resolveInterchangeRoute(entryId, exitId);
  if (!selection.ok) return selection;
  const { entry, exit, direction } = selection;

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
  } satisfies RouteResult;
}
