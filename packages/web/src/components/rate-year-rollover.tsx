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
  nextNoticeAt,
}: {
  renderedYear: RateYear;
  renderedCalendarYear: number;
  nextNoticeAt?: number;
}) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function checkSchedule() {
      clearTimeout(timer);
      const now = Date.now();
      if (
        getRateYear(now) !== renderedYear ||
        getCalendarYear(now) !== renderedCalendarYear ||
        (nextNoticeAt !== undefined && now >= nextNoticeAt)
      ) {
        window.location.reload();
        return;
      }

      const checkAt = Math.min(
        getNextRateSchedule(now)?.effectiveAt ?? Infinity,
        getNextYearStart(renderedCalendarYear),
        nextNoticeAt ?? Infinity,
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
  }, [renderedYear, renderedCalendarYear, nextNoticeAt]);

  return null;
}
