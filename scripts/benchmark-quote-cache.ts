/**
 * From the repo root:
 * TSX_TSCONFIG_PATH="$PWD/packages/web/tsconfig.json" pnpm --filter @407-tolls/scripts exec \
 *   node --expose-gc --import tsx benchmark-quote-cache.ts
 * Set VERIFY_QUOTES=1 to print a fingerprint of the complete trip sweep and sample commutes.
 */
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import {
  calculateToll,
  computeAllTimeSlotCosts,
  computeCommuteEstimate,
  getAllBreakdowns,
  RateYearSchema,
  VehicleClassIdSchema,
  type CommuteInput,
  type RateYear,
  type RouteInput,
} from "../packages/core/src";
import { interchanges } from "../packages/web/src/data";
import { resolveInterchangeRoute } from "../packages/web/src/lib/load-toll-points";

interface Scenario {
  route: RouteInput;
  year: RateYear;
}

const weekdayMorning = { dayType: "weekday", slot: "7am" } as const;
const repeats = 20_000;

function buildScenarios(): Scenario[] {
  const scenarios: Scenario[] = [];
  for (const entry of interchanges) {
    for (const exit of interchanges) {
      const selection = resolveInterchangeRoute(entry.id, exit.id);
      if (!selection.ok) continue;
      for (const { value: year } of RateYearSchema.options) {
        for (const vehicleClassId of VehicleClassIdSchema.options) {
          for (const hasTransponder of [false, true]) {
            scenarios.push({
              year,
              route: {
                entryZone: entry.zone,
                exitZone: exit.zone,
                entryKm: entry.km,
                exitKm: exit.km,
                direction: selection.direction,
                vehicleClassId,
                hasTransponder,
              },
            });
          }
        }
      }
    }
  }
  return scenarios;
}

function makeCommute(route: RouteInput): CommuteInput {
  return {
    route,
    tripType: "round_trip",
    commuteDays: [1, 2, 3, 4, 5],
    goTimeSlot: weekdayMorning,
    returnTimeSlot: { dayType: "weekday", slot: "330pm" },
    weekendGoTimeSlot: { dayType: "weekend_or_holiday", slot: "10am" },
    weekendReturnTimeSlot: { dayType: "weekend_or_holiday", slot: "7pm" },
  };
}

function printRepeatedTiming(label: string, quote: () => number) {
  let total = 0;
  for (let i = 0; i < repeats; i++) total += quote();

  const timings = [];
  for (let round = 0; round < 5; round++) {
    const start = performance.now();
    for (let i = 0; i < repeats; i++) total += quote();
    timings.push((performance.now() - start) * 1000 / repeats);
  }
  const median = timings.sort((a, b) => a - b)[2]!;
  console.log(`${label}: ${median.toFixed(2)} µs/quote (median, checksum ${total})`);
}

const collectGarbage = global.gc;
if (!collectGarbage) throw new Error("Run Node with --expose-gc to measure retained memory.");

const scenarios = buildScenarios();
collectGarbage();
const baselineHeap = process.memoryUsage().heapUsed;
const sweepStart = performance.now();
let total = 0;
for (const { route, year } of scenarios) {
  total += calculateToll({ ...route, timeSlot: weekdayMorning }, year).totalCents;
}
const elapsed = performance.now() - sweepStart;
collectGarbage();
const retainedMiB = (process.memoryUsage().heapUsed - baselineHeap) / 1024 ** 2;
console.log(`Trip sweep (${scenarios.length} inputs): ${(elapsed * 1000 / scenarios.length).toFixed(2)} µs/quote, ${retainedMiB.toFixed(2)} MiB retained (checksum ${total})`);

const sample = resolveInterchangeRoute("25", "33");
if (!sample.ok) throw new Error("Benchmark route is unavailable.");
const route: RouteInput = {
  entryZone: sample.entry.zone,
  exitZone: sample.exit.zone,
  entryKm: sample.entry.km,
  exitKm: sample.exit.km,
  direction: sample.direction,
  vehicleClassId: "light",
  hasTransponder: true,
};
const toll = { ...route, timeSlot: weekdayMorning };
const commute = makeCommute(route);
printRepeatedTiming("Repeat trip", () => calculateToll(toll, 2026).totalCents);
printRepeatedTiming("Repeat time chart", () => computeAllTimeSlotCosts(route, 2026).length);
printRepeatedTiming("Repeat round-trip commute", () => computeCommuteEstimate(commute, 2026).perMonthCents);

if (process.env.VERIFY_QUOTES === "1") {
  const hash = createHash("sha256");
  for (const { route, year } of scenarios) {
    hash.update(JSON.stringify(getAllBreakdowns(route, year)));
  }
  for (const { value: year } of RateYearSchema.options) {
    for (const day of [0, 1, 2, 3, 4, 5, 6] as const) {
      hash.update(JSON.stringify(computeCommuteEstimate({ ...commute, commuteDays: [day] }, year)));
    }
  }
  console.log(`Quote fingerprint: ${hash.digest("hex")}`);
}
