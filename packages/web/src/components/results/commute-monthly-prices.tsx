import type { CommuteRateComparison } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";
import { CommuteRateWindowPicker } from "./commute-rate-window-picker";
import { formatRateChange, formatRateEffectiveDate } from "./upcoming-rate-summary";

export function CommuteMonthlyPrices({
  currentCents,
  accountFeeCents,
  comparison,
}: {
  currentCents: number;
  accountFeeCents?: number;
  comparison?: CommuteRateComparison;
}) {
  const upcoming = comparison && "nextCents" in comparison ? comparison : undefined;
  const choices = comparison && "quotes" in comparison ? comparison : undefined;
  const deltaStyle = upcoming && upcoming.changeCents > 0
    ? "bg-amber-100 text-amber-900"
    : upcoming && upcoming.changeCents < 0 ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700";

  return (
    <>
      <dl className="divide-y divide-slate-100 border-t border-slate-200">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5">
          <dt>
            <p className="text-sm font-medium text-slate-800">
              {comparison ? "Current monthly average" : "Monthly average"}
            </p>
            {accountFeeCents !== undefined && (
              <p className="mt-0.5 text-xs text-slate-600">Includes {formatDollars(accountFeeCents)}/mo account fee</p>
            )}
          </dt>
          <dd className="text-right text-2xl leading-tight font-semibold tracking-tight tabular-nums text-slate-950">
            {formatDollars(currentCents)}<span className="ml-1 text-xs font-normal tracking-normal text-slate-600">/mo</span>
          </dd>
        </div>
        {upcoming && (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5">
            <dt>
              <p className="text-sm font-medium text-slate-800">From {formatRateEffectiveDate(upcoming.effectiveAt)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                <span className={`rounded-md px-1.5 py-0.5 font-medium tabular-nums ${deltaStyle}`}>
                  {formatRateChange(upcoming.changeCents, "month")}
                </span>
                <span>Same travel days</span>
              </p>
            </dt>
            <dd className="text-right text-lg leading-tight font-semibold tabular-nums text-slate-800">
              {formatDollars(upcoming.nextCents)}<span className="ml-1 text-xs font-normal text-slate-600">/mo</span>
            </dd>
          </div>
        )}
      </dl>
      {choices && (
        <CommuteRateWindowPicker
          key={`${choices.effectiveAt}:${choices.departureWindows.map(({ slot }) => slot).join(",")}:${choices.returnWindows.map(({ slot }) => slot).join(",")}`}
          comparison={choices}
        />
      )}
    </>
  );
}
