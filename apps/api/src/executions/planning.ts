import { ConflictException, ForbiddenException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { readingView } from "../readings/readings";
import { versionDto } from "../tasks/tasks";
export const executionInclude = {
  taskOccurrences: {
    orderBy: { taskId: "asc" },
    include: {
      scheduleDeferrals: true,
      taskVersion: true,
      inspectionResult: {
        include: { deviceReading: true, retainedReading: true },
      },
    },
  },
} satisfies Prisma.DailyGroupExecutionInclude;
export type LoadedExecution = Prisma.DailyGroupExecutionGetPayload<{
  include: typeof executionInclude;
}>;
export function activeOccurrences(e: LoadedExecution) {
  return e.taskOccurrences.filter(o => o.scheduleDeferrals.length === 0);
}
export function occurrenceView(o: Omit<LoadedExecution["taskOccurrences"][number], "scheduleDeferrals">) {
  const r = o.inspectionResult;
  return {
    occurrenceId: o.id,
    taskId: o.taskId,
    deviceId: o.deviceId,
    deviceName: o.deviceName,
    required: o.required,
    definition: versionDto(o.taskVersion),
    result: r
      ? {
          ...(r.deviceReading ? { reading: readingView(r.deviceReading) } : {}),
          ...(r.retainedReading && !r.readingId
            ? { retainedReading: readingView(r.retainedReading) }
            : {}),
          outcome: r.outcome,
          comment: r.comment,
          numericValue: r.numericValue?.toString() ?? null,
          readingId: r.readingId,
          observedAt: r.observedAt?.toISOString() ?? null,
        }
      : null,
  };
}
export type PlanItem = Omit<
  ReturnType<typeof occurrenceView>,
  "occurrenceId"
> & { occurrenceId: string | null };
/** Documented INFO satisfies documentation only, never physical completion. */
export function documented(item: PlanItem) {
  const r = item.result;
  if (!r?.outcome || !["OK", "MINOR", "MAJOR", "INFO"].includes(r.outcome))
    return false;
  if (r.outcome !== "OK" && !r.comment?.trim()) return false;
  if (r.outcome === "INFO" || item.definition.valueKind === "NONE")
    return r.numericValue === null && r.readingId === null;
  if (item.definition.valueKind === "HOURS")
    return r.readingId !== null && r.numericValue === null;
  return (
    item.definition.valueKind === "NUMBER" &&
    r.numericValue !== null &&
    /^-?(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/.test(r.numericValue) &&
    (r.numericValue.split(".")[1]?.length ?? 0) <=
      (item.definition.scale ?? 6) &&
    r.readingId === null
  );
}
export function summarize(items: PlanItem[]) {
  const valid = items.filter(documented);
  return {
    total: items.length,
    required: items.filter((i) => i.required).length,
    remainingRequired: items.filter((i) => i.required && !documented(i)).length,
    documented: valid.length,
    physicallyPerformed: valid.filter((i) => i.result?.outcome !== "INFO")
      .length,
    ok: valid.filter((i) => i.result?.outcome === "OK").length,
    minor: valid.filter((i) => i.result?.outcome === "MINOR").length,
    major: valid.filter((i) => i.result?.outcome === "MAJOR").length,
    info: valid.filter((i) => i.result?.outcome === "INFO").length,
  };
}
export function assertStartAssignment(
  matches: { id: string; performerId: string }[],
  actorId: string,
) {
  if (matches.length !== 1)
    throw new ConflictException(
      matches.length ? "Ambiguous assignment" : "Unassigned group",
    );
  if (matches[0]!.performerId !== actorId) throw new ForbiddenException();
  return matches[0]!;
}
export function ensureSameDay(before: string, after: string) {
  if (before !== after) throw new ConflictException("DAY_CLOSED");
}
