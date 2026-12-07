import { ConflictException } from "@nestjs/common";
import { CalendarDefinition, isDue } from "./calendar";
export type ScheduleException = {
  requestedDate: Date;
  targetDate: Date;
  postponed: boolean;
};
/** Moving an unfilled occurrence takes precedence over both regular and added dates. */
export function dueWithExceptions(v: CalendarDefinition, day: Date, exceptions: ScheduleException[]) {
  if (!v.enabled || day < v.effectiveFromDate) return false;
  if (exceptions.some(e => e.postponed && +e.requestedDate === +day)) return false;
  return isDue(v, day) || exceptions.some(e => +e.targetDate === +day);
}
export function assertDeferrable(source: { state: string; hasResult: boolean }) {
  if (source.state !== "DRAFT" || source.hasResult)
    throw new ConflictException("Only an unfilled draft control can be postponed");
}
