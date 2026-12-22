import {
  getWeekdaySlotLabel,
  WEEKEND_SLOT_LABELS,
  type CommuteEstimate,
  type CommuteSchedule,
  type RateYear,
  type ResolvedTimeSlot,
} from "@407-tolls/core";

type TimingGroup = {
  days?: string;
  departureLabel: string;
  departure: ResolvedTimeSlot;
  returnTime?: ResolvedTimeSlot;
};

function formatWindow(time: ResolvedTimeSlot, rateYear: RateYear): string {
  const label = time.dayType === "weekday"
    ? getWeekdaySlotLabel(time.slot, rateYear)
    : WEEKEND_SLOT_LABELS[time.slot];
  const [start, end] = label.split(" - ");
  if (!start || !end) return label;

  const period = end.slice(-2);
  const startLabel = start.endsWith(period) ? start.slice(0, -2) : start.replace(/([ap]m)$/, " $1");
  return `${startLabel}–${end.replace(/([ap]m)$/, " $1")}`;
}

const roundTripLegLayout = "grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-x-2 min-[360px]:block";
const timingSurface = "rounded-xl border border-slate-200 bg-slate-50";

function TimingSummary({
  rateYear,
  groups,
}: {
  rateYear: RateYear;
  groups: TimingGroup[];
}) {
  return (
    <section
      aria-label="Times used for this estimate"
      className={`${timingSurface} px-3.5 py-3 sm:px-4`}
    >
      <p className="text-xs font-semibold text-slate-700">{rateYear} rates</p>
      <div className="mt-2 divide-y divide-slate-200">
        {groups.map(({ days, departureLabel, departure, returnTime }) => (
          <div key={days ?? departureLabel} className="py-2.5 first:pt-0 last:pb-0">
            {days && <p className="mb-1.5 text-xs font-medium text-slate-700">{days}</p>}
            <dl className={returnTime ? "grid gap-x-3 gap-y-1 min-[360px]:grid-cols-2" : ""}>
              <div className={returnTime ? roundTripLegLayout : "flex flex-wrap items-baseline gap-x-2.5"}>
                <dt className="text-xs text-slate-600">{departureLabel}</dt>
                <dd className="text-sm font-medium tabular-nums text-slate-900">{formatWindow(departure, rateYear)}</dd>
              </div>
              {returnTime && (
                <div className={roundTripLegLayout}>
                  <dt className="text-xs text-slate-600">Return</dt>
                  <dd className="text-sm font-medium tabular-nums text-slate-900">{formatWindow(returnTime, rateYear)}</dd>
                </div>
              )}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SharedTripTiming({ timeSlot, rateYear }: { timeSlot: ResolvedTimeSlot; rateYear: RateYear }) {
  const departureLabel = timeSlot.dayType === "weekday" ? "Weekday entry" : "Weekend or holiday entry";
  return (
    <dl
      aria-label="Times used for this estimate"
      className={`${timingSurface} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 py-2.5`}
    >
      <div>
        <dt className="text-xs font-medium text-slate-600">{departureLabel}</dt>
        <dd className="mt-0.5 text-[15px] font-semibold leading-snug tracking-tight tabular-nums text-slate-950">
          {formatWindow(timeSlot, rateYear)}
        </dd>
      </div>
      <div className="border-l border-slate-200 pl-3">
        <dt className="sr-only">Rate year</dt>
        <dd className="whitespace-nowrap text-xs font-medium text-slate-600">{rateYear} rates</dd>
      </div>
    </dl>
  );
}

export function SharedCommuteTiming({
  schedule,
  estimate,
}: {
  schedule: CommuteSchedule;
  estimate: Pick<CommuteEstimate, "rateYear" | "weekdayDaysPerYear" | "weekendDaysPerYear" | "holidayDaysPerYear">;
}) {
  const groups: TimingGroup[] = [];
  const { rateYear, weekdayDaysPerYear, weekendDaysPerYear, holidayDaysPerYear } = estimate;

  if (weekdayDaysPerYear > 0) {
    groups.push({
      days: "Weekdays",
      departureLabel: "Departure",
      departure: schedule.goTimeSlot,
      returnTime: schedule.tripType === "round_trip" ? schedule.returnTimeSlot : undefined,
    });
  }

  if (weekendDaysPerYear > 0) {
    const days = holidayDaysPerYear > 0 ? "Weekend & holiday rates" : "Weekend rates";
    groups.push({
      days,
      departureLabel: "Departure",
      departure: schedule.weekendGoTimeSlot,
      returnTime: schedule.tripType === "round_trip" ? schedule.weekendReturnTimeSlot : undefined,
    });
  }

  return <TimingSummary rateYear={rateYear} groups={groups} />;
}
