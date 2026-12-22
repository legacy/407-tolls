"use client";

import { useState } from "react";
import { formatTimeWindow, type CommuteRateComparisonChoices, type RateYear, type WeekdayRateWindow } from "@407-tolls/core";
import { getCommuteRateRange } from "@/lib/commute-rate-range";
import { formatDollars, formatTimeWindowLabel } from "@/lib/format";
import { StyledSelect } from "../ui/styled-select";
import { formatMonthlyChangeRange, formatRateEffectiveDate } from "./upcoming-rate-summary";

function windowOptions(windows: readonly WeekdayRateWindow[]) {
  return [
    { value: "", label: "Any new window" },
    ...windows.map(({ slot, startMinute, endMinute }) => ({
      value: slot,
      label: formatTimeWindowLabel(formatTimeWindow(startMinute, endMinute)),
    })),
  ];
}

export function CommuteRateWindowPicker({ comparison, rateYear }: {
  comparison: CommuteRateComparisonChoices;
  rateYear: RateYear;
}) {
  const { departureWindows, returnWindows, effectiveAt } = comparison;
  const chooseDeparture = departureWindows.length > 1;
  const chooseReturn = returnWindows.length > 1;
  const [departure, setDeparture] = useState("");
  const [returnSlot, setReturnSlot] = useState("");
  const range = getCommuteRateRange(comparison.quotes, { departure, returnSlot });

  return (
    <div className="space-y-3 border-t border-slate-200 pt-3">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-semibold text-slate-900">From {formatRateEffectiveDate(effectiveAt)}</p>
          <div aria-live="polite" aria-atomic="true" className="text-right">
            {range && (
              <>
                <p className="whitespace-nowrap text-lg font-semibold leading-tight tabular-nums text-slate-950">
                  {formatDollars(range.lowest.nextCents)}
                  {range.lowest.nextCents !== range.highest.nextCents && `–${formatDollars(range.highest.nextCents)}`}
                  <span className="ml-0.5 text-xs font-normal text-slate-600">/mo</span>
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-slate-600">
                  {formatMonthlyChangeRange(range.lowest.changeCents, range.highest.changeCents)}
                </p>
              </>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Your weekday {chooseDeparture && chooseReturn ? "departure and return windows split."
            : chooseDeparture ? "departure window splits." : "return window splits."} Both estimates use {rateYear} travel days.
        </p>
      </div>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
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
    </div>
  );
}
