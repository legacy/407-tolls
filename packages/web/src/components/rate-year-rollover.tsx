"use client";

import { useEffect } from "react";
import {
  getNextRateSchedule,
  getNextYearStart,
  getRateYear,
  getCalendarYear,
  type RateYear,
} from "@407-tolls/core";

export function RateYearRollover({
  renderedYear,
  renderedCalendarYear,
}: {
  renderedYear: RateYear;
  renderedCalendarYear: number;
}) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function checkSchedule() {
      clearTimeout(timer);
      const now = Date.now();
      if (
        getRateYear(now) !== renderedYear ||
        getCalendarYear(now) !== renderedCalendarYear
      ) {
        window.location.reload();
        return;
      }

      const checkAt = Math.min(
        getNextRateSchedule(now)?.effectiveAt ?? Infinity,
        getNextYearStart(renderedCalendarYear),
      );
      timer = setTimeout(checkSchedule, Math.min(checkAt - now, 2 ** 31 - 1));
    }

    checkSchedule();
    window.addEventListener("pageshow", checkSchedule);
    document.addEventListener("visibilitychange", checkSchedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", checkSchedule);
      document.removeEventListener("visibilitychange", checkSchedule);
    };
  }, [renderedYear, renderedCalendarYear]);

  return null;
}
