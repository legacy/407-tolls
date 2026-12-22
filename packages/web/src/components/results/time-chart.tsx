import type { DayType, ResolvedTimeSlot, TimeSlotCost } from "@407-tolls/core";
import { formatDollars, formatTimeWindowLabel } from "@/lib/format";
import { getTripTimeSavings } from "@/lib/trip-time-savings";
import { Card } from "../ui/card";

const DAY_LABELS: Record<DayType, string> = {
  weekday: "Weekdays",
  weekend_or_holiday: "Weekends and holidays",
};

export function TimeChart({ data, selected }: { data: readonly TimeSlotCost[]; selected: ResolvedTimeSlot }) {
  if (data.length === 0) return null;

  const comparison = getTripTimeSavings(data, selected);
  const cheaper = comparison && comparison.savingsCents > 0 ? comparison : undefined;
  const otherDayType = selected.dayType === "weekday" ? "weekend_or_holiday" : "weekday";
  const dayTypes = [selected.dayType, otherDayType] as const;
  const maxCost = Math.max(...data.map(({ totalCents }) => totalCents));

  return (
    <Card>
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full ${cheaper ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {cheaper ? (
                <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              ) : (
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              )}
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-slate-900">
              {cheaper
                ? `Save ${formatDollars(cheaper.savingsCents)} on this trip`
                : comparison ? "Lowest price selected" : "Compare entry times"}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
              {cheaper
                ? `${formatDollars(cheaper.current.totalCents)} to ${formatDollars(cheaper.best.totalCents)} · ${DAY_LABELS[selected.dayType]}, ${formatTimeWindowLabel(cheaper.best.label)}`
                : comparison ? `${DAY_LABELS[selected.dayType]} · See all entry times` : "See all entry times"}
            </span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 text-slate-500 group-open:rotate-180" fill="none">
            <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <table className="w-full border-t border-slate-100 text-xs">
          <caption className="sr-only">Toll estimates by entry time</caption>
          {dayTypes.map((dayType) => {
            const slots = data.filter((slot) => slot.dayType === dayType);
            if (slots.length === 0) return null;
            const minCost = Math.min(...slots.map(({ totalCents }) => totalCents));

            return (
              <tbody key={dayType}>
                <tr>
                  <th scope="rowgroup" colSpan={3} className="px-4 pb-1 pt-3 text-left font-medium text-slate-600 sm:px-6">
                    {DAY_LABELS[dayType]}
                  </th>
                </tr>
                {slots.map((slot) => (
                  <SlotRow
                    key={slot.slot}
                    slot={slot}
                    isCurrent={dayType === selected.dayType && slot.slot === selected.slot}
                    isCheapest={slot.totalCents === minCost}
                    maxCost={maxCost}
                  />
                ))}
              </tbody>
            );
          })}
        </table>
      </details>
    </Card>
  );
}

function SlotRow({ slot, isCurrent, isCheapest, maxCost }: {
  slot: TimeSlotCost;
  isCurrent: boolean;
  isCheapest: boolean;
  maxCost: number;
}) {
  const barPercent = maxCost > 0 ? (slot.totalCents / maxCost) * 100 : 0;
  const priceColor = isCurrent ? "text-blue-700" : isCheapest ? "text-emerald-700" : "text-slate-600";

  return (
    <tr className={isCurrent ? "bg-blue-50/60" : undefined}>
      <th scope="row" className="whitespace-nowrap py-2 pl-4 pr-2 text-left font-medium text-slate-700 sm:pl-6">
        {formatTimeWindowLabel(slot.label)}
      </th>
      <td aria-hidden="true" className="hidden w-full px-2 min-[360px]:table-cell">
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${isCurrent ? "bg-blue-500" : isCheapest ? "bg-emerald-400" : "bg-slate-300"}`}
            style={{ width: `${barPercent}%` }}
          />
        </div>
      </td>
      <td className={`whitespace-nowrap py-2 pl-2 pr-4 text-right tabular-nums sm:pr-6 ${priceColor}`}>
        {formatDollars(slot.totalCents)}
        {isCurrent && <span className="ml-1.5 font-medium">Your time</span>}
        {!isCurrent && isCheapest && <span className="ml-1.5 font-medium">Lowest</span>}
      </td>
    </tr>
  );
}
