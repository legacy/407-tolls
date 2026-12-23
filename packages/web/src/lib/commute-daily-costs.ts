import type { CommuteEstimate } from "@407-tolls/core";

export function getCommuteDailyCosts(estimate: CommuteEstimate) {
  const {
    weekdayGoCostCents,
    weekdayReturnCostCents,
    weekendGoCostCents,
    weekendReturnCostCents,
    weekendDaysPerYear,
    holidayDaysPerYear,
  } = estimate;

  return {
    weekdayCents: weekdayGoCostCents + weekdayReturnCostCents,
    weekendOrHolidayCents: weekendGoCostCents + weekendReturnCostCents,
    weekendOrHolidayLabel: holidayDaysPerYear === 0 ? "Weekend days"
      : holidayDaysPerYear === weekendDaysPerYear ? "Weekday holidays" : "Weekends & holidays",
  };
}
