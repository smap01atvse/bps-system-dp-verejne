import { z } from "zod";
const id = z.uuid();
export const hoursInput = z.string().regex(/^(0|[1-9][0-9]{0,10})(\.[0-9])?$/);
export const readingInput = z
  .object({
    operationId: id,
    valueHours: hoursInput,
    allowDecrease: z.boolean().optional(),
    reason: z.string().trim().min(1).max(1000).optional(),
  })
  .strict()
  .refine((v) => !v.allowDecrease || !!v.reason);
export const correctionInput = z
  .object({
    operationId: id,
    valueHours: hoursInput,
    allowDecrease: z.boolean().optional(),
    reason: z.string().trim().min(1).max(1000),
  })
  .strict();
export const readingDto = z.object({
  id,
  deviceId: id,
  valueHours: z.string(),
  decreaseAllowed: z.boolean(),
  observedAt: z.string(),
  recordedAt: z.string(),
  recordedBy: id,
  source: z.literal("MANUAL"),
  replacesReadingId: id.nullable(),
  reason: z.string().nullable(),
  operationId: id,
});
export const readingContracts = [
  {
    operationId: "listDeviceReadings",
    method: "get",
    path: "/devices/{id}/readings",
    query: z.object({ page: z.number().int().positive().optional() }),
    response: z.object({
      items: z.array(
        z.object({
          original: readingDto,
          effective: readingDto,
          corrections: z.array(readingDto),
        }),
      ),
      page: z.number().int(),
      total: z.number().int(),
    }),
  },
  {
    operationId: "createDeviceReading",
    method: "post",
    path: "/devices/{id}/readings",
    body: readingInput,
    response: readingDto,
  },
  {
    operationId: "correctDeviceReading",
    method: "post",
    path: "/readings/{id}/corrections",
    body: correctionInput,
    response: readingDto,
  },
] as const;
