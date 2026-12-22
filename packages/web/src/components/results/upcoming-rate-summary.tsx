import { TOLL_TIME_ZONE, type RateComparison } from "@407-tolls/core";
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

export function UpcomingRateSummary({
  comparison,
  unit,
  showDate = true,
}: {
  comparison: RateComparison;
  unit: "trip" | "month";
  showDate?: boolean;
}) {
  const { effectiveAt, nextCents, changeCents } = comparison;
  const monthly = unit === "month";
  const changeLabel = formatRateChange(changeCents, unit);

  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 ${showDate ? "border-t border-slate-200 pt-3" : "rounded-lg bg-slate-50 px-3 py-2"}`}>
      <div>
        {showDate && <p className="text-sm font-semibold text-slate-900">Rates from {formatRateEffectiveDate(effectiveAt)}</p>}
        <p className="mt-0.5 text-xs text-slate-600">
          {changeLabel}{monthly && " for the same travel days"}
        </p>
      </div>
      <p className="text-base font-semibold tabular-nums text-slate-950">
        {formatDollars(nextCents)}
        {monthly && <span className="ml-0.5 text-xs font-normal text-slate-600">/mo</span>}
      </p>
    </div>
  );
}
