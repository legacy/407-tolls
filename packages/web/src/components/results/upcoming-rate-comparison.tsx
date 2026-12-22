import { formatTimeWindow, type TripRateComparison } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";
import { formatRateEffectiveDate, UpcomingRateSummary } from "./upcoming-rate-summary";

export function UpcomingTripRates({ comparison }: { comparison: TripRateComparison }) {
  if (!("windows" in comparison)) {
    return <UpcomingRateSummary comparison={comparison} unit="trip" />;
  }

  return (
    <div className="border-t border-slate-200 pt-3">
      <p className="text-sm font-semibold text-slate-900">Rates from {formatRateEffectiveDate(comparison.effectiveAt)}</p>
      <dl className="mt-2 divide-y divide-slate-200 rounded-lg bg-slate-50 px-3">
        {comparison.windows.map(({ startMinute, endMinute, nextCents }) => (
          <div key={startMinute} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
            <dt className="text-sm text-slate-700">{formatTimeWindow(startMinute, endMinute)}</dt>
            <dd className="text-sm font-semibold tabular-nums text-slate-950">{formatDollars(nextCents)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
