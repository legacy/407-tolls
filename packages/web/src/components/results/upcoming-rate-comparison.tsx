import { formatTimeWindow, type TripRateComparison } from "@407-tolls/core";
import { formatDollars, formatTimeWindowLabel } from "@/lib/format";
import { formatRateChange, formatRateEffectiveDate, RateChangeBadge } from "./upcoming-rate-summary";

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
      <p className="mt-0.5 text-xs text-slate-600">Your weekday entry window splits under the new rates.</p>
      <dl className="mt-2 divide-y divide-slate-100 border-y border-slate-100">
        {comparison.windows.map(({ startMinute, endMinute, nextCents, changeCents }) => (
          <div key={startMinute} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-2">
            <dt className="text-sm font-medium text-slate-700">
              {formatTimeWindowLabel(formatTimeWindow(startMinute, endMinute))}
            </dt>
            <dd className="text-right tabular-nums">
              <span className="block text-sm font-semibold text-slate-950">{formatDollars(nextCents)}</span>
              <span className="block text-xs text-slate-600">{formatRateChange(changeCents, "trip")}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
