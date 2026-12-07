export type CalendarDefinition = {
  enabled: boolean;
  scheduleKind: string;
  intervalUnit: string | null;
  intervalCount: number | null;
  anchorDate: Date;
  effectiveFromDate: Date;
};
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
export const dateValue = (date: string) => new Date(`${date}T00:00:00.000Z`);
export function addDays(day: string, count: number) {
  const d = dateValue(day);
  d.setUTCDate(d.getUTCDate() + count);
  return isoDate(d);
}
const dayNumber = (d: Date) => Math.floor(d.getTime() / 86400000);
function clamped(year: number, month: number, day: number) {
  const d = new Date(0);
  d.setUTCFullYear(year, month + 1, 0);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(Math.min(day, d.getUTCDate()));
  return d;
}
/** Fixed calendar from the ORIGINAL anchor; no elapsed or meter-based schedules. */
export function isDue(v: CalendarDefinition, date: Date): boolean {
  if (!v.enabled || date < v.effectiveFromDate || date < v.anchorDate)
    return false;
  const days = dayNumber(date) - dayNumber(v.anchorDate);
  if (v.scheduleKind === "ONCE") return days === 0;
  const n = v.intervalCount;
  if (v.scheduleKind !== "RECURRING" || !n || n < 1) return false;
  if (v.intervalUnit === "DAY" || v.intervalUnit === "WEEK")
    return days % (n * (v.intervalUnit === "WEEK" ? 7 : 1)) === 0;
  const months =
    (date.getUTCFullYear() - v.anchorDate.getUTCFullYear()) * 12 +
    date.getUTCMonth() -
    v.anchorDate.getUTCMonth();
  const step = n * (v.intervalUnit === "YEAR" ? 12 : 1);
  return (
    ["MONTH", "YEAR"].includes(v.intervalUnit ?? "") &&
    months % step === 0 &&
    date.getTime() ===
      clamped(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        v.anchorDate.getUTCDate(),
      ).getTime()
  );
}
export function versionOn<T extends CalendarDefinition>(
  versions: T[],
  day: Date,
): T | undefined {
  return versions
    .filter((v) => v.effectiveFromDate <= day)
    .sort(
      (a, b) => b.effectiveFromDate.getTime() - a.effectiveFromDate.getTime(),
    )[0];
}
export function previewDates(v: CalendarDefinition, from: string, to: string) {
  const result: string[] = [];
  const end = dateValue(to);
  for (
    const day = dateValue(from);
    day <= end;
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    if (isDue(v, day)) result.push(isoDate(day));
  }
  return result;
}
