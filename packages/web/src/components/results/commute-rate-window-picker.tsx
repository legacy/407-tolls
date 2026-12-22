"use client";

import { useState } from "react";
import { formatTimeWindow, type CommuteRateComparisonChoices } from "@407-tolls/core";
import { StyledSelect } from "../ui/styled-select";
import { formatRateEffectiveDate, UpcomingRateSummary } from "./upcoming-rate-summary";

export function CommuteRateWindowPicker({ comparison }: { comparison: CommuteRateComparisonChoices }) {
  const { departureWindows, returnWindows, effectiveAt } = comparison;
  const chooseDeparture = departureWindows.length > 1;
  const chooseReturn = returnWindows.length > 1;
  const [departure, setDeparture] = useState("");
  const [returnSlot, setReturnSlot] = useState("");
  const quote = comparison.quotes.find((option) => (
    (!chooseDeparture || option.departure === departure) &&
    (!chooseReturn || option.returnSlot === returnSlot)
  ));

  return (
    <div className="space-y-2 border-t border-slate-200 pt-3">
      <div>
        <p className="text-sm font-semibold text-slate-900">Rates from {formatRateEffectiveDate(effectiveAt)}</p>
        <p className="mt-0.5 text-xs text-slate-600">
          Choose your weekday {chooseDeparture && chooseReturn ? "departure and return times"
            : chooseDeparture ? "departure time" : "return time"} to compare monthly costs.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {chooseDeparture && (
          <StyledSelect
            label="Upcoming departure"
            options={departureWindows.map(({ slot, startMinute, endMinute }) => ({
              value: slot, label: formatTimeWindow(startMinute, endMinute),
            }))}
            value={departure}
            onChange={setDeparture}
          />
        )}
        {chooseReturn && (
          <StyledSelect
            label="Upcoming return"
            options={returnWindows.map(({ slot, startMinute, endMinute }) => ({
              value: slot, label: formatTimeWindow(startMinute, endMinute),
            }))}
            value={returnSlot}
            onChange={setReturnSlot}
          />
        )}
      </div>
      <div aria-live="polite">
        {quote && <UpcomingRateSummary comparison={{ ...quote, effectiveAt }} unit="month" showDate={false} />}
      </div>
    </div>
  );
}
