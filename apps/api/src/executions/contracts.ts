import { z } from "zod";
import { readingInput, readingDto } from "../readings/contracts";
import { storedVersion } from "../tasks/contracts";
const id = z.uuid();
const day = z.iso.date();
const result = z
  .object({
    outcome: z.string().nullable(),
    comment: z.string().nullable(),
    numericValue: z.string().nullable(),
    readingId: id.nullable(),
    observedAt: z.string().nullable(),
    reading: readingDto.optional(),
    retainedReading: readingDto.optional(),
  })
  .nullable();
const item = z.object({
  occurrenceId: id.nullable(),
  taskId: id,
  deviceId: id,
  deviceName: z.string(),
  required: z.boolean(),
  definition: storedVersion,
  result,
});
const summary = z.object({
  total: z.number().int(),
  required: z.number().int(),
  remainingRequired: z.number().int(),
  documented: z.number().int(),
  physicallyPerformed: z.number().int(),
  ok: z.number().int(),
  minor: z.number().int(),
  major: z.number().int(),
  info: z.number().int(),
});
export const executionResponse = z.object({
  qrRequired: z.boolean().optional(),
  id,
  plantId: id,
  taskGroupId: id,
  groupName: z.string(),
  performerId: id,
  assignmentId: id,
  businessDate: day,
  state: z.enum(["DRAFT", "READY", "SUBMITTED"]),
  version: z.number().int(),
  startedAt: z.string(),
  serverTime: z.string(),
  timeZone: z.string(),
  dayClosed: z.boolean(),
  canEdit: z.boolean(),
  summary,
  items: z.array(item),
});
export const planResponse = z.object({
  plantId: id,
  date: day,
  today: day,
  serverTime: z.string(),
  timeZone: z.string(),
  groups: z.array(
    z.object({
      id,
      name: z.string(),
      active: z.boolean(),
      assignmentStatus: z.enum([
        "ASSIGNED",
        "UNASSIGNED",
        "UNAVAILABLE",
        "AMBIGUOUS",
      ]),
      performerId: id.nullable(),
      performerName: z.string().nullable(),
      executionId: id.nullable(),
      version: z.number().int().nullable(),
      state: z.string().nullable(),
      canStart: z.boolean(),
      qrRequired: z.boolean().optional(),
      verifiedDeviceIds: z.array(id).optional(),
      summary,
      items: z.array(item),
    }),
  ),
});
export const startInput = z.object({}).strict();
export const versionInput = z
  .object({ expectedVersion: z.number().int().positive() })
  .strict();
export const resultInput = versionInput
  .extend({
    operationId: id.optional(),
    capturedAt: z.iso.datetime().optional(),
    items: z
      .array(
        z
          .object({
            occurrenceId: id,
            outcome: z.enum(["OK", "MINOR", "MAJOR", "INFO"]).nullable(),
            comment: z.string().trim().max(4000).nullable(),
            numericValue: z.string().max(24).nullable(),
            reading: readingInput.optional(),
            readingId: id.optional(),
          })
          .strict()
          .refine((v) =>
            v.outcome === null
              ? v.comment === null
              : v.outcome === "OK" || !!v.comment,
          ),
      )
      .min(1)
      .max(100)
      .refine(
        (items) =>
          new Set(items.map((i) => i.occurrenceId.toLowerCase())).size ===
          items.length,
      ),
  })
  .strict();
export const executionContracts = [
  {
    operationId: "saveExecutionResults",
    method: "patch",
    path: "/executions/{id}/results",
    body: resultInput,
    response: executionResponse,
  },
  {
    operationId: "completeExecution",
    method: "post",
    path: "/executions/{id}/complete",
    body: versionInput,
    response: executionResponse,
  },
  {
    operationId: "reopenExecution",
    method: "post",
    path: "/executions/{id}/reopen",
    body: versionInput,
    response: executionResponse,
  },
  {
    operationId: "getDailyPlan",
    method: "get",
    path: "/plants/{id}/plan",
    query: z.object({ date: day.optional() }),
    response: planResponse,
  },
  {
    operationId: "startGroupExecution",
    method: "post",
    path: "/task-groups/{id}/executions/start",
    body: startInput,
    response: executionResponse,
  },
  {
    operationId: "getExecution",
    method: "get",
    path: "/executions/{id}",
    response: executionResponse,
  },
] as const;
