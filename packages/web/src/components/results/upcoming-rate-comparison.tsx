import { formatTimeWindow, type TripRateComparison } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";
import { formatRateEffectiveDate, RateChangeBadge } from "./upcoming-rate-summary";

export function UpcomingTripRates({ comparison }: { comparison: TripRateComparison }) {
  if (!("windows" in comparison)) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-t border-slate-200 pt-3">
        <div>
          <p className="text-sm font-medium text-slate-800">From {formatRateEffectiveDate(comparison.effectiveAt)}</p>
          <div className="mt-1">
            <RateChangeBadge changeCents={comparison.changeCents} unit="trip" />
          </div>
        </div>
        <p className="text-right text-lg font-semibold tabular-nums text-slate-800">
          {formatDollars(comparison.nextCents)}
        </p>
      </div>
    );
  }

  return (
    <div className="border-t border-slate-200 pt-3">
      <p className="text-sm font-semibold text-slate-900">From {formatRateEffectiveDate(comparison.effectiveAt)}</p>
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
