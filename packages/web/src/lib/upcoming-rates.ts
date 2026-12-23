import { TOLL_TIME_ZONE } from "@407-tolls/core";
import { formatDollars } from "./format";

export type RateUnit = "trip" | "month";
export type RateTrend = "increase" | "decrease" | "mixed";

const effectiveDateFormat = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: TOLL_TIME_ZONE,
});

export function formatRateEffectiveDate(effectiveAt: number): string {
  return effectiveDateFormat.format(effectiveAt);
}

function formatRateChange(changeCents: number, unit: RateUnit): string {
  if (changeCents === 0) return unit === "month" ? "No change" : "Same price for this trip";
  return `${formatDollars(Math.abs(changeCents))} ${changeCents > 0 ? "more" : "less"} per ${unit}`;
}

export function formatRateChangeRange(low: number, high: number, unit: RateUnit): string {
  if (low === high) return formatRateChange(low, unit);
  if (low > 0) return `${formatDollars(low)}–${formatDollars(high)} more per ${unit}`;
  if (high < 0) return `${formatDollars(-high)}–${formatDollars(-low)} less per ${unit}`;
  if (low === 0) return `No change to ${formatRateChange(high, unit)}`;
  if (high === 0) return `${formatRateChange(low, unit)} to no change`;
  return `${formatDollars(-low)} less to ${formatRateChange(high, unit)}`;
}

/** Only call a set of prices an increase or decrease when every price moves that way. */
export function getRateTrend(changesCents: readonly number[]): RateTrend {
  if (changesCents.length === 0) return "mixed";
  if (changesCents.every((change) => change > 0)) return "increase";
  if (changesCents.every((change) => change < 0)) return "decrease";
  return "mixed";
}
