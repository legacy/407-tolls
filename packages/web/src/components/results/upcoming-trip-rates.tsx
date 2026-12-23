import { formatTimeWindow, type TripRateComparison } from "@407-tolls/core";
import { formatTimeWindowLabel } from "@/lib/format";
import { priceLayouts, UpcomingPrice, UpcomingRatePanel } from "./upcoming-rate-panel";

export function UpcomingTripRates({ comparison }: { comparison: TripRateComparison }) {
  if (!("windows" in comparison)) {
    return (
      <UpcomingRatePanel
        effectiveAt={comparison.effectiveAt}
        note="Same trip"
        changesCents={[comparison.changeCents]}
        price={<UpcomingPrice lowest={comparison} unit="trip" />}
      />
    );
  }

  return (
    <UpcomingRatePanel
      effectiveAt={comparison.effectiveAt}
      note="Your weekday entry window splits into new times."
      changesCents={comparison.windows.map(({ changeCents }) => changeCents)}
    >
      <dl className="mt-3 divide-y divide-slate-900/10 border-t border-slate-900/10">
        {comparison.windows.map((window) => (
          <div key={window.startMinute} className={`flex flex-col gap-x-4 pt-2.5 not-last:pb-2.5 ${priceLayouts.single}`}>
            <dt className="text-sm leading-6 font-medium text-slate-700">
              {formatTimeWindowLabel(formatTimeWindow(window.startMinute, window.endMinute))}
            </dt>
            <dd><UpcomingPrice lowest={window} unit="trip" /></dd>
          </div>
        ))}
      </dl>
    </UpcomingRatePanel>
  );
}
