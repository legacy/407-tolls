import { TOLL_TIME_ZONE } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";

const effectiveDateFormat = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: TOLL_TIME_ZONE,
});

export function formatRateEffectiveDate(effectiveAt: number): string {
  return effectiveDateFormat.format(effectiveAt);
}

export function formatRateChange(changeCents: number, unit: "trip" | "month"): string {
  if (changeCents === 0) return unit === "month" ? "No change" : "Same price for this trip";
  return `${formatDollars(Math.abs(changeCents))} ${changeCents > 0 ? "more" : "less"} per ${unit}`;
}

export function RateChangeBadge({ changeCents, unit }: { changeCents: number; unit: "trip" | "month" }) {
  const color = changeCents > 0 ? "bg-amber-100 text-amber-900"
    : changeCents < 0 ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700";

  return (
    <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ${color}`}>
      {formatRateChange(changeCents, unit)}
    </span>
  );
}

export function formatMonthlyChangeRange(low: number, high: number): string {
  if (low === high) return formatRateChange(low, "month");
  if (low > 0) return `${formatDollars(low)}–${formatDollars(high)} more per month`;
  if (high < 0) return `${formatDollars(-high)}–${formatDollars(-low)} less per month`;
  if (low === 0) return `No change to ${formatRateChange(high, "month")}`;
  if (high === 0) return `${formatRateChange(low, "month")} to no change`;
  return `${formatDollars(-low)} less to ${formatRateChange(high, "month")}`;
}
