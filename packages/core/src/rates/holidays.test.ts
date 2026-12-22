import { describe, expect, it } from "vitest";
import { getCommuteCalendar, getDayType } from "./holidays";

describe("commute calendar totals", () => {
  it("counts all weekdays and statutory holidays, including holidays that fall on weekends", () => {
    expect(getCommuteCalendar(2026)).toEqual({ weekdays: 261, statutoryHolidays: 9, weekdayHolidays: 8 });
    expect(getCommuteCalendar(2027)).toEqual({ weekdays: 261, statutoryHolidays: 9, weekdayHolidays: 7 });
  });

  it("uses the weekend table for statutory holidays and the weekday table for Civic Holiday", () => {
    expect(getDayType(new Date(2026, 0, 1))).toBe("weekend_or_holiday");
    expect(getDayType(new Date(2026, 7, 3))).toBe("weekday");
  });
});
