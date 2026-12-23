import type { CommuteEstimate } from "@407-tolls/core";
import { getCommuteDailyCosts } from "@/lib/commute-daily-costs";
import { formatDollars } from "@/lib/format";

export function CommutePriceSummary({ estimate, accountFeeCents, hasComparison }: {
  estimate: CommuteEstimate;
  accountFeeCents: number;
  hasComparison: boolean;
}) {
  const { weekdayCents, weekendOrHolidayCents, weekendOrHolidayLabel } = getCommuteDailyCosts(estimate);
  const hasWeekdays = estimate.weekdayDaysPerYear > 0;
  const hasWeekendOrHoliday = estimate.weekendDaysPerYear > 0;
  const hasDifferentDailyPrices = hasWeekdays && hasWeekendOrHoliday && weekdayCents !== weekendOrHolidayCents;

  return (
    <div className="space-y-4">
      <div>
        <dl>
          <div>
            <dt className="text-sm font-medium text-slate-600">
              {hasComparison ? "Current monthly average" : "Monthly average"}
            </dt>
            <dd className="mt-1 text-4xl leading-none font-semibold tracking-tight tabular-nums text-slate-950">
              {formatDollars(estimate.perMonthCents)}<Unit>/mo</Unit>
            </dd>
          </div>
          <div className="mt-2.5 text-sm tabular-nums text-slate-600">
            <dt className="sr-only">Yearly total</dt>
            <dd><span className="font-medium text-slate-800">{formatDollars(estimate.perYearCents)}</span> per year</dd>
            {!hasDifferentDailyPrices && (
              <>
                <dt className="sr-only">Cost per travel day</dt>
                <dd className="mt-0.5">
                  <span className="font-medium text-slate-800">
                    {formatDollars(hasWeekdays ? weekdayCents : weekendOrHolidayCents)}
                  </span> per travel day
                </dd>
              </>
            )}
          </div>
        </dl>
        {accountFeeCents > 0 && (
          <p className="mt-2 text-xs text-slate-600">
            Monthly and yearly totals include the {formatDollars(accountFeeCents)} monthly account fee.
          </p>
        )}
      </div>

      {hasDifferentDailyPrices && (
        <dl aria-label="Cost per travel day" className="grid gap-2 min-[380px]:grid-cols-2 sm:gap-3">
          <DailyPrice label="Regular weekdays" cents={weekdayCents} />
          <DailyPrice label={weekendOrHolidayLabel} cents={weekendOrHolidayCents} />
        </dl>
      )}
    </div>
  );
}

function DailyPrice({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="rounded-xl bg-slate-100/70 px-3 py-3 sm:px-4">
      <dt className="text-xs text-slate-600">{label}</dt>
      <dd className="mt-1 text-lg leading-tight font-semibold tabular-nums text-slate-900">
        {formatDollars(cents)}<Unit>/day</Unit>
      </dd>
    </div>
  );
}

function Unit({ children }: { children: string }) {
  return <span className="ml-1 text-sm font-normal tracking-normal text-slate-600">{children}</span>;
}
