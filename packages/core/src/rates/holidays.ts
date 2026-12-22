import type { DayType, RateYear } from "../types";

// Holiday dates used for 2026 and 2027 commute estimates.
// https://www.ontario.ca/document/your-guide-employment-standards-act-0/public-holidays
const ONTARIO_STATUTORY_HOLIDAYS = [
  "2026-01-01", // New Year's Day
  "2026-02-16", // Family Day
  "2026-04-03", // Good Friday
  "2026-05-18", // Victoria Day
  "2026-07-01", // Canada Day
  "2026-09-07", // Labour Day
  "2026-10-12", // Thanksgiving
  "2026-12-25", // Christmas
  "2026-12-26", // Boxing Day
  "2027-01-01", // New Year's Day
  "2027-02-15", // Family Day
  "2027-03-26", // Good Friday
  "2027-05-24", // Victoria Day
  "2027-07-01", // Canada Day
  "2027-09-06", // Labour Day
  "2027-10-11", // Thanksgiving
  "2027-12-25", // Christmas
  "2027-12-26", // Boxing Day
];

const TOLL_HOLIDAYS = new Set(ONTARIO_STATUTORY_HOLIDAYS);

export function getCommuteCalendar(year: RateYear) {
  const firstDay = new Date(Date.UTC(year, 0, 1));
  const daysInYear = (Date.UTC(year + 1, 0, 1) - firstDay.getTime()) / 86_400_000;
  let weekdays = Math.floor(daysInYear / 7) * 5;
  for (let offset = 0; offset < daysInYear % 7; offset++) {
    const day = (firstDay.getUTCDay() + offset) % 7;
    if (day >= 1 && day <= 5) weekdays++;
  }

  const holidays = ONTARIO_STATUTORY_HOLIDAYS.filter((date) => date.startsWith(`${year}-`));
  const weekdayHolidays = holidays.filter((date) => {
    const day = new Date(date).getUTCDay();
    return day >= 1 && day <= 5;
  }).length;

  return { weekdays, statutoryHolidays: holidays.length, weekdayHolidays };
}

export function isOntarioHolidayDate(isoDate: string): boolean {
  return TOLL_HOLIDAYS.has(isoDate);
}

export function isOntarioHoliday(date: Date): boolean {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return isOntarioHolidayDate(`${y}-${m}-${d}`);
}

export function getDayType(date: Date): DayType {
  const day = date.getDay();
  if (day === 0 || day === 6 || isOntarioHoliday(date)) {
    return "weekend_or_holiday";
  }
  return "weekday";
}
