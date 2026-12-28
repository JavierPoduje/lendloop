const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
const HALF_YEAR_DAYS = 183;

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

// "Mon 4 Jan", or "4 Jan" without the weekday. The year is added only when the date is more than six months from today.
export function formatDate(iso: string, today: string, { weekday = true } = {}): string {
  const date = new Date(utc(iso));
  const far = Math.abs(utc(iso) - utc(today)) / DAY_MS > HALF_YEAR_DAYS;
  return [weekday ? WEEKDAYS[date.getUTCDay()] : null, date.getUTCDate(), MONTHS[date.getUTCMonth()], far ? date.getUTCFullYear() : null]
    .filter((part) => part !== null)
    .join(" ");
}

// Inclusive: a loan from Mon 4 Jan to Fri 8 Jan is 5 days.
export function dayCount(start: string, end: string): number {
  return Math.round((utc(end) - utc(start)) / DAY_MS) + 1;
}
