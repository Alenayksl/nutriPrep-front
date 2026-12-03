import { DAYS_OF_WEEK, type DayOfWeek } from "../../api/types";

// The API plans by weekday, not by date. The UI shows the current Monday–Sunday so the date picker
// and the "Dec 1 – Dec 7" label make sense; picking a date just selects its weekday.

export const DAILY_GUIDE_KCAL = 2000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const weekdayOf = (d: Date): DayOfWeek => DAYS_OF_WEEK[(d.getDay() + 6) % 7];

export function currentWeek(now = new Date()) {
  const monday = startOfDay(now);
  monday.setDate(monday.getDate() - ((now.getDay() + 6) % 7));
  const dates = DAYS_OF_WEEK.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  return { dates, today: weekdayOf(now) };
}

/** yyyy-mm-dd in local time, for <input type="date">. */
export const toInputDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fromInputDate = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
export const formatShort = (d: Date) => short.format(d);
export const formatRange = (dates: Date[]) => `${formatShort(dates[0])} – ${formatShort(dates[6])}`;

export const kcal = (n: number) => `${Math.round(n).toLocaleString("en-US")} kcal`;
