import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DirectionSchema,
  RateYearSchema,
  VehicleClassIdSchema,
  ZONES,
  type DayType,
  type Direction,
  type RateKey,
  type VehicleRates,
} from "../types";
import { getRateSchedule } from "./rate-year";
import { WEEKEND_BOUNDARIES } from "./time-slots";

interface PublishedRateChart {
  source: string;
  chart: string;
  rates: Record<Direction, Record<DayType, Record<number, number[]>>>;
  fees: Omit<VehicleRates, "rates">;
  transponderLease: ReturnType<typeof getRateSchedule>["transponderLease"] | null;
}

describe.each(RateYearSchema.options.map((schema) => schema.value))("%i published rate charts", (year) => {
  const schedule = getRateSchedule(year);

  it.each(VehicleClassIdSchema.options)("matches the complete %s chart", (vehicle) => {
    const path = new URL(`./fixtures/${year}-${vehicle}.json`, import.meta.url);
    const chart: PublishedRateChart = JSON.parse(readFileSync(path, "utf8"));
    const { rates, ...fees } = schedule.vehicles[vehicle];
    const windowsByDay = [
      ["weekday", schedule.weekdayWindows],
      ["weekend_or_holiday", WEEKEND_BOUNDARIES],
    ] as const;

    expect(chart.chart, chart.source).toMatch(new RegExp(`^${year} `));
    expect(fees, chart.source).toEqual(chart.fees);
    expect(vehicle === "motorcycle" ? null : schedule.transponderLease, chart.source).toEqual(chart.transponderLease);

    const expectedKeys = new Set<string>();
    const mismatches: Array<{ key: RateKey; published: number; actual: number | undefined }> = [];
    for (const direction of DirectionSchema.options) {
      for (const [day, windows] of windowsByDay) {
        const chartRows = chart.rates[direction][day];
        expect(Object.keys(chartRows).map(Number), `${chart.source} ${direction} ${day} window starts`)
          .toEqual(windows.map(([minute]) => minute));

        for (const [minute, slot] of windows) {
          const published = chartRows[minute]!;
          expect(published, `${direction} ${day} ${slot} zone count`).toHaveLength(ZONES.length);
          for (const [index, zone] of ZONES.entries()) {
            const key: RateKey = `${day}:${direction}:${slot}:${zone}`;
            expectedKeys.add(key);
            const expected = published[index]!;
            if (rates[key] !== expected) {
              mismatches.push({ key, published: expected, actual: rates[key] });
            }
          }
        }
      }
    }

    expect(mismatches, chart.source).toEqual([]);
    expect(Object.keys(rates).filter((key) => !expectedKeys.has(key)), "unpublished rate keys").toEqual([]);
  });
});
