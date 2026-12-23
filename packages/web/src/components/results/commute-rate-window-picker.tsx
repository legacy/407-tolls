"use client";

import { useState } from "react";
import { formatTimeWindow, type CommuteRateComparisonChoices, type WeekdayRateWindow } from "@407-tolls/core";
import { getCommuteRateRange } from "@/lib/commute-rate-range";
import { formatTimeWindowLabel } from "@/lib/format";
import { StyledSelect } from "../ui/styled-select";
import { UpcomingPrice, UpcomingRatePanel } from "./upcoming-rate-panel";

function windowOptions(windows: readonly WeekdayRateWindow[]) {
  return [
    { value: "", label: "All upcoming windows" },
    ...windows.map(({ slot, startMinute, endMinute }) => ({
      value: slot,
      label: formatTimeWindowLabel(formatTimeWindow(startMinute, endMinute)),
    })),
  ];
}

export function CommuteRateWindowPicker({ comparison }: {
  comparison: CommuteRateComparisonChoices;
}) {
  const { departureWindows, returnWindows, effectiveAt } = comparison;
  const chooseDeparture = departureWindows.length > 1;
  const chooseReturn = returnWindows.length > 1;
  const [departure, setDeparture] = useState("");
  const [returnSlot, setReturnSlot] = useState("");
  const range = getCommuteRateRange(comparison.quotes, { departure, returnSlot });

  if (!range) return null;
  const { lowest, highest } = range;

  return (
    <UpcomingRatePanel
      effectiveAt={effectiveAt}
      note="Same travel days"
      changesCents={[lowest.changeCents, highest.changeCents]}
      priceLayout={lowest.nextCents === highest.nextCents ? "single" : "range"}
      price={(
        <div aria-live="polite" aria-atomic="true">
          <UpcomingPrice lowest={lowest} highest={highest} unit="month" />
        </div>
      )}
    >
      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        Your weekday {chooseDeparture && chooseReturn ? "departure and return windows split"
          : chooseDeparture ? "departure window splits" : "return window splits"} under the new rates.
      </p>
      <div className="mt-3 grid gap-3 min-[480px]:grid-cols-2">
        {chooseDeparture && (
          <StyledSelect
            label="Upcoming departure"
            options={windowOptions(departureWindows)}
            value={departure}
            onChange={setDeparture}
          />
        )}
        {chooseReturn && (
          <StyledSelect
            label="Upcoming return"
            options={windowOptions(returnWindows)}
            value={returnSlot}
            onChange={setReturnSlot}
          />
        )}
      </div>
    </UpcomingRatePanel>
  );
}
