export type WeekEnd = 5 | 7;
export const DEADLINE_TIME_ZONE = "Europe/Vienna";
export const isoDay = (date: Date) => date.toISOString().slice(0, 10);
export const dayDate = (day: string) => new Date(`${day}T12:00:00Z`);
export function viennaToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: DEADLINE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}
export function shiftDay(day: string, amount: number) {
  const date = dayDate(day); date.setUTCDate(date.getUTCDate() + amount); return isoDay(date);
}
export function weekDeadline(today: string, weekEnd: WeekEnd = 5) {
  const weekday = dayDate(today).getUTCDay() || 7;
  return shiftDay(today, (weekEnd - weekday + 7) % 7);
}
export function displayDay(day: string, style: "short" | "long" = "short") {
  return new Intl.DateTimeFormat("de-AT", { timeZone: "UTC", weekday: style === "long" ? "long" : "short", day: "numeric", month: style === "long" ? "long" : "short", ...(style === "long" ? { year: "numeric" } : {}) }).format(dayDate(day));
}
export function inputDay(day: string) { return day.split("-").reverse().join("."); }
export function parseDay(value: string): string | null {
  const text = value.trim(), iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text), local = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (!iso && !local) return null;
  const year = Number(iso?.[1] ?? local![3]), month = Number(iso?.[2] ?? local![2]), day = Number(iso?.[3] ?? local![1]);
  if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const result = new Date(Date.UTC(year, month - 1, day, 12));
  return result.getUTCFullYear() === year && result.getUTCMonth() === month - 1 && result.getUTCDate() === day ? isoDay(result) : null;
}
export function relativeDeadline(day: string, today: string) {
  return day === today ? "Heute" : day === shiftDay(today, 1) ? "Morgen" : day === shiftDay(today, -1) ? "Gestern" : displayDay(day);
}
export function monthShift(month: string, amount: number) {
  const date = dayDate(`${month}-01`); date.setUTCMonth(date.getUTCMonth() + amount); return isoDay(date).slice(0, 7);
}
export function calendarDays(month: string) {
  const first = `${month}-01`, start = shiftDay(first, -((dayDate(first).getUTCDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, index) => shiftDay(start, index));
}
