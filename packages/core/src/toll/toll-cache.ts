import type { RateYear } from "../types";
import type {
  VehicleClass,
  DayType,
  Direction,
  WeekdaySlot,
  WeekendSlot,
  Zone,
  ResolvedTimeSlot,
  RouteInput,
  TollBreakdown,
  ZoneTollDetail,
} from "../types";
import { WEEKEND_SLOTS } from "../types";
import { getVehicleClass, buildRateKey, getRateYear, getWeekdaySlots } from "../rates";
import { computeZoneDistances } from "./compute-zone-distances";

const MAX_CACHED_ROUTES = 256;
const cache = new Map<string, TollBreakdown[]>();

function cacheKey(input: RouteInput, rateYear: RateYear): string {
  return [
    rateYear,
    input.vehicleClassId,
    input.entryZone,
    input.entryKm,
    input.exitZone,
    input.exitKm,
    input.direction,
    input.hasTransponder ? 1 : 0,
  ].join(":");
}

function buildBreakdown({
  vehicleClass,
  rateYear,
  zones,
  direction,
  dayType,
  slot,
  hasTransponder,
}: {
  vehicleClass: VehicleClass;
  rateYear: RateYear;
  zones: Array<{ zone: Zone; distanceKm: number }>;
  direction: Direction;
  dayType: DayType;
  slot: WeekdaySlot | WeekendSlot;
  hasTransponder: boolean;
}): TollBreakdown {
  const perZone: ZoneTollDetail[] = new Array(zones.length);
  let exactTollCents = 0;

  for (let i = 0; i < zones.length; i++) {
    const { zone, distanceKm } = zones[i]!;
    const key = buildRateKey({ dayType, direction, slot, zone });
    const rateCentsPerKm = vehicleClass.rates[key];

    if (rateCentsPerKm === undefined) {
      throw new Error(`Unknown rate key: ${key}`);
    }

    const exactCostCents = rateCentsPerKm * distanceKm;
    exactTollCents += exactCostCents;
    perZone[i] = { zone, distanceKm, rateCentsPerKm, costCents: Math.round(exactCostCents) };
  }

  const tollCents = Math.round(exactTollCents);

  const appliedCameraCharge = hasTransponder ? 0 : vehicleClass.cameraChargeCents;

  return {
    rateYear,
    totalCents: tollCents + vehicleClass.tripChargeCents + appliedCameraCharge,
    tollCents,
    tripChargeCents: vehicleClass.tripChargeCents,
    cameraChargeCents: appliedCameraCharge,
    perZone,
    direction,
    timeSlot: { dayType, slot },
  } as TollBreakdown;
}

export function getAllBreakdowns(input: RouteInput, rateYear = getRateYear()): TollBreakdown[] {
  const key = cacheKey(input, rateYear);
  const cached = cache.get(key);
  if (cached) {
    // Move the route to the end so the oldest entry is the least recently used.
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }

  const vehicleClass = getVehicleClass({ id: input.vehicleClassId, rateYear });
  const { direction, hasTransponder } = input;
  const zones = computeZoneDistances(input);
  const shared = { vehicleClass, rateYear, zones, direction, hasTransponder };

  const weekdaySlots = getWeekdaySlots(rateYear);
  const breakdowns: TollBreakdown[] = new Array(weekdaySlots.length + WEEKEND_SLOTS.length);
  let idx = 0;

  for (const slot of weekdaySlots) {
    breakdowns[idx++] = buildBreakdown({ ...shared, dayType: "weekday", slot });
  }
  for (const slot of WEEKEND_SLOTS) {
    breakdowns[idx++] = buildBreakdown({ ...shared, dayType: "weekend_or_holiday", slot });
  }

  if (cache.size >= MAX_CACHED_ROUTES) {
    cache.delete(cache.keys().next().value!);
  }
  cache.set(key, breakdowns);
  return breakdowns;
}

export function findBreakdown(
  breakdowns: TollBreakdown[],
  timeSlot: ResolvedTimeSlot,
): TollBreakdown {
  const match = breakdowns.find(
    (b) => b.timeSlot.dayType === timeSlot.dayType && b.timeSlot.slot === timeSlot.slot,
  );
  if (!match) throw new Error(`No breakdown for ${timeSlot.dayType}:${timeSlot.slot}`);
  return match;
}
