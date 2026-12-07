import { z } from "zod";
import { taskListFilters } from "./list-filters";
const id = z.uuid();
const day = z.iso.date();
export const definitionFields = z
  .object({
    effectiveFromDate: day,
    enabled: z.boolean(),
    name: z.string().trim().min(1).max(160),
    instructions: z.string().trim().max(4000),
    required: z.boolean(),
    valueKind: z.enum(["NONE", "NUMBER", "HOURS"]),
    unit: z.string().trim().min(1).max(20).nullable(),
    scale: z.number().int().min(0).max(6).nullable(),
    scheduleKind: z.enum(["ONCE", "RECURRING"]),
    intervalUnit: z.enum(["DAY", "WEEK", "MONTH", "YEAR"]).nullable(),
    intervalCount: z.number().int().min(1).max(2147483647).nullable(),
    anchorDate: day,
  })
  .strict();
function validDefinition(v: z.infer<typeof definitionFields>) {
  return (
    (v.scheduleKind !== "ONCE" || v.anchorDate >= v.effectiveFromDate) &&
    (v.scheduleKind === "ONCE"
      ? v.intervalUnit === null && v.intervalCount === null
      : v.intervalUnit !== null && v.intervalCount !== null) &&
    (v.valueKind === "NONE"
      ? v.unit === null && v.scale === null
      : v.valueKind === "HOURS"
        ? v.unit === "h" && v.scale === 1
        : v.scale !== null)
  );
}
export const definitionInput = definitionFields.refine(validDefinition);
export const taskInput = z
  .object({
    plantId: id,
    taskGroupId: id,
    deviceId: id,
    definition: definitionInput,
  })
  .strict();
export const publishInput = definitionFields
  .extend({ expectedLatestRevision: z.number().int().positive() })
  .strict()
  .refine(validDefinition);
export const previewInput = z
  .object({
    plantId: id,
    definition: definitionInput,
    fromDate: day,
    toDate: day,
  })
  .strict()
  .refine(
    (v) =>
      v.toDate >= v.fromDate &&
      (Date.parse(v.toDate) - Date.parse(v.fromDate)) / 86400000 <= 365,
  );
export const storedVersion = definitionFields.extend({
  id,
  taskId: id,
  revision: z.number().int().positive(),
});
export const taskResult = z.object({
  id, inspectionId: id, observedAt: z.string(), businessDate: day,
  outcome: z.enum(["OK", "MINOR", "MAJOR", "INFO"]), name: z.string(), comment: z.string().nullable(),
  value: z.string().nullable(), unit: z.string().nullable(),
});
export const taskSummary = z.object({
  id,
  plantId: id,
  taskGroupId: id,
  deviceId: id,
  groupName: z.string(),
  deviceName: z.string(),
  deviceQrCode: z.string().nullable(),
  scheduledTomorrow: z.boolean(),
  latestVersion: storedVersion,
  currentVersion: storedVersion.nullable(),
  lastResult: taskResult.nullable(),
});
export const versionsResponse = z.object({
  taskId: id,
  today: day,
  timeZone: z.string(),
  versions: z.array(storedVersion),
});
export const taskContracts = [
  { operationId: "listTaskResults", method: "get", path: "/tasks/{id}/results",
    query: z.object({ page: z.number().int().positive().optional() }),
    response: z.object({page:z.number().int(),total:z.number().int(),timeZone:z.string(),items:z.array(taskResult)}),
  },
  {
    operationId: "listTasks",
    method: "get",
    path: "/tasks",
    query: taskListFilters.extend({
      plantId: id,
      page: z.number().int().positive().optional(),
    }),
    response: z.object({
      items: z.array(taskSummary),
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
      today: day,
      timeZone: z.string(),
    }),
  },
  {
    operationId: "scheduleTaskTomorrow", method: "post", path: "/tasks/{id}/tomorrow",
    body: z.object({ expectedDate: day }).strict(),
    response: z.object({ id, taskId: id, date: day, postponed: z.boolean() }),
  },
  {
    operationId: "createTask",
    method: "post",
    path: "/tasks",
    body: taskInput,
    response: storedVersion,
  },
  {
    operationId: "listTaskVersions",
    method: "get",
    path: "/tasks/{id}/versions",
    response: versionsResponse,
  },
  {
    operationId: "publishTaskVersion",
    method: "post",
    path: "/tasks/{id}/versions",
    body: publishInput,
    response: storedVersion,
  },
  {
    operationId: "previewTaskDates",
    method: "post",
    path: "/tasks/preview",
    body: previewInput,
    response: z.object({
      dates: z.array(day),
      timeZone: z.string(),
      today: day,
    }),
  },
] as const;
