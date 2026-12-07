import { z } from "zod";
import { executionResponse } from "../executions/contracts";
import { readingDto } from "../readings/contracts";
const id = z.uuid();
export const submissionInput = z
  .object({
    businessDate: z.iso.date(),
    executions: z
      .array(
        z.object({ id, expectedVersion: z.number().int().positive() }).strict(),
      )
      .min(1)
      .max(50)
      .refine(
        (a) => new Set(a.map((e) => e.id.toLowerCase())).size === a.length,
      ),
  })
  .strict();
export const historyQuery = z
  .object({
    plantId: id,
    page: z.coerce.number().int().positive().max(1000000).optional(),
    fromDate: z.iso.date().optional(),
    toDate: z.iso.date().optional(),
  })
  .strict()
  .refine((q) => !q.fromDate || !q.toDate || q.fromDate <= q.toDate);
const report = z.object({
  id,
  plantId: id,
  plantName: z.string(),
  performerId: id,
  performerName: z.string(),
  reviewState: z.string().optional(),
  performerEmail: z.string().nullable(),
  businessDate: z.iso.date(),
  submittedAt: z.string(),
  late: z.boolean(),
  timeZone: z.string(),
  visibleGroups: z.number().int(),
  summary: executionResponse.shape.summary,
});
export const reportDetail = report.extend({
  timeZone: z.string(),
  groups: z.array(executionResponse),
  readingCorrections: z.array(
    z.object({
      readingId: id,
      original: readingDto,
      effective: readingDto,
      corrections: z.array(readingDto),
    }),
  ),
});
export const inspectionContracts = [
  {
    operationId: "submitInspection",
    method: "post",
    path: "/plants/{id}/inspections",
    headers: z.object({ "Idempotency-Key": id }),
    body: submissionInput,
    response: z.object({ id, submittedAt: z.string() }),
  },
  {
    operationId: "listInspections",
    method: "get",
    path: "/inspections",
    query: historyQuery,
    response: z.object({
      page: z.number().int(),
      total: z.number().int(),
      items: z.array(report),
    }),
  },
  {
    operationId: "getInspection",
    method: "get",
    path: "/inspections/{id}",
    response: reportDetail,
  },
] as const;
