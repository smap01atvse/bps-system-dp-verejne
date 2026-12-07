import { ConflictException } from "@nestjs/common";
export type AssignmentInterval = {
  id: string;
  performerId: string;
  validFromDate: Date;
  validToDate: Date | null;
  version: number;
};
export type RangeChange = { from: Date; to: Date | null; performerId: string };
export function businessDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}
/** Half-open intervals. Keep the original ID on the left to preserve historical FKs. */
export function replaceRange(
  intervals: AssignmentInterval[],
  range: RangeChange,
  executions: Date[],
  today: string,
) {
  if (
    range.from.toISOString().slice(0, 10) < today ||
    (range.to && range.to <= range.from)
  )
    throw new ConflictException("Invalid or past range");
  if (executions.some((d) => d >= range.from && (!range.to || d < range.to)))
    throw new ConflictException("Execution already exists in range");
  const removed: AssignmentInterval[] = [];
  const left: AssignmentInterval[] = [];
  const right: {
    performerId: string;
    validFromDate: Date;
    validToDate: Date | null;
  }[] = [];
  for (const a of intervals) {
    if (
      (a.validToDate && a.validToDate <= range.from) ||
      (range.to && a.validFromDate >= range.to)
    )
      continue;
    if (
      executions.some(
        (d) =>
          d >= range.from &&
          d >= a.validFromDate &&
          (!a.validToDate || d < a.validToDate),
      )
    )
      throw new ConflictException("Historical assignment would change");
    if (a.validFromDate < range.from)
      left.push({ ...a, validToDate: range.from });
    else removed.push(a);
    if (range.to && (!a.validToDate || a.validToDate > range.to))
      right.push({
        performerId: a.performerId,
        validFromDate: range.to,
        validToDate: a.validToDate,
      });
  }
  const remaining = intervals.filter(
    (a) =>
      !removed.some((r) => r.id === a.id) && !left.some((l) => l.id === a.id),
  );
  const resulting = [
    ...remaining,
    ...left,
    ...right,
    {
      performerId: range.performerId,
      validFromDate: range.from,
      validToDate: range.to,
    },
  ].sort((a, b) => a.validFromDate.getTime() - b.validFromDate.getTime());
  for (let i = 1; i < resulting.length; i++) {
    const previous = resulting[i - 1]!;
    const current = resulting[i]!;
    if (!previous.validToDate || previous.validToDate > current.validFromDate)
      throw new ConflictException("Overlapping schedule");
  }
  return {
    removed,
    left,
    created: [
      ...right,
      {
        performerId: range.performerId,
        validFromDate: range.from,
        validToDate: range.to,
      },
    ],
  };
}
