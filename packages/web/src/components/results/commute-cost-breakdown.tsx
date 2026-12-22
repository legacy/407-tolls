import { getCommuteCalendar, type CommuteEstimate } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";

const costColors = {
  weekday: "bg-blue-600",
  weekend: "bg-teal-600",
  account: "bg-slate-500",
};

export function CommuteCostBreakdown({
  estimate,
  isRoundTrip,
}: {
  estimate: CommuteEstimate;
  isRoundTrip: boolean;
}) {
  const {
    weekdayGoCostCents,
    weekdayReturnCostCents,
    weekendGoCostCents,
    weekendReturnCostCents,
    weekdayDaysPerYear,
    weekendDaysPerYear,
    holidayDaysPerYear,
    perYearCents,
    rateYear,
  } = estimate;
  const calendar = getCommuteCalendar(rateYear);
  const travelDays = weekdayDaysPerYear + weekendDaysPerYear;
  const weekdayCost = weekdayGoCostCents + weekdayReturnCostCents;
  const weekendCost = weekendGoCostCents + weekendReturnCostCents;
  const weekdayTotal = weekdayCost * weekdayDaysPerYear;
  const weekendTotal = weekendCost * weekendDaysPerYear;
  const accountTotal = perYearCents - weekdayTotal - weekendTotal;
  const weekendDays = weekendDaysPerYear - holidayDaysPerYear;
  const weekends = `${weekendDays} weekend ${weekendDays === 1 ? "day" : "days"}`;
  const holidays = `${holidayDaysPerYear} weekday ${holidayDaysPerYear === 1 ? "holiday" : "holidays"}`;
  const weekendLabel = holidayDaysPerYear === 0 ? "Weekend rates" : weekendDays === 0
    ? "Holiday rates" : "Weekend & holiday rates";
  const weekendDayCount = weekendDays > 0 && holidayDaysPerYear > 0
    ? `${weekends} + ${holidays}` : holidayDaysPerYear > 0 ? holidays : weekends;

  const rows = [
    {
      id: "weekday",
      label: "Weekday rates",
      color: costColors.weekday,
      total: weekdayTotal,
      calculation: `${weekdayDaysPerYear} ${weekdayDaysPerYear === 1 ? "day" : "days"} × ${formatDollars(weekdayCost)}/day`,
      legs: [weekdayGoCostCents, weekdayReturnCostCents] as const,
      show: weekdayDaysPerYear > 0,
    },
    {
      id: "weekend",
      label: weekendLabel,
      color: costColors.weekend,
      total: weekendTotal,
      calculation: `${weekendDayCount} × ${formatDollars(weekendCost)}/day`,
      legs: [weekendGoCostCents, weekendReturnCostCents] as const,
      show: weekendDaysPerYear > 0,
    },
    {
      id: "account",
      label: "Account fee",
      color: costColors.account,
      total: accountTotal,
      calculation: `${formatDollars(accountTotal / 12)}/mo × 12 months`,
      show: accountTotal > 0,
    },
  ].filter(({ show }) => show);

  return (
    <details className="group border-t border-slate-200">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
        Cost breakdown
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 text-slate-500 group-open:rotate-180" fill="none">
          <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3.5 sm:px-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div>
            <p className="text-xs font-medium text-slate-600">Annual estimate · {rateYear} rates</p>
            <p className="mt-0.5 text-2xl leading-tight font-semibold tracking-tight tabular-nums text-slate-950">
              {formatDollars(perYearCents)}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-right">
            {travelDays} travel {travelDays === 1 ? "day" : "days"} per year
            <br />
            {formatDollars(Math.round(perYearCents / 52))}/week on average
          </p>
        </div>

        <dl className="mt-2 divide-y divide-slate-200">
          {rows.map(({ id, label, color, calculation, total, legs }) => (
            <div key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-2.5">
              <dt className="flex items-start gap-2.5">
                <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${color}`} />
                <div>
                  <p className="text-sm font-medium text-slate-900">{label}</p>
                  <p className="text-xs leading-relaxed text-slate-600">{calculation}</p>
                  {isRoundTrip && legs && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      {formatDollars(legs[0])} departure · {formatDollars(legs[1])} return
                    </p>
                  )}
                </div>
              </dt>
              <dd className="text-right text-sm font-semibold tabular-nums text-slate-900">{formatDollars(total)}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-slate-200 pt-2.5 text-xs leading-relaxed text-slate-600">
          {rateYear} calendar · {calendar.weekdays} weekdays · {calendar.statutoryHolidays} Ontario statutory holidays
        </p>
      </div>
    </details>
  );
}
