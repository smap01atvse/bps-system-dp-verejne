import { z } from "zod";
const id = z.uuid();
export const verifyInput = z
  .object({ deviceId: id, code: z.string().trim().min(1).max(160) })
  .strict();
export const verificationResponse = z.object({ deviceIds: z.array(id) });
export const fileInput = z
  .object({
    id,
    title: z.string().trim().min(1).max(160),
    mime: z.enum(["image/jpeg", "image/png"]),
    base64: z.string().min(8).max(349528),
    occurrenceId: id.optional(),
  })
  .strict();
export const documentInput = z
  .object({
    id,
    title: z.string().trim().min(1).max(160),
    url: z
      .url()
      .max(2000)
      .refine((v) => {
        try {
          const u = new URL(v);
          return u.protocol === "https:" && !u.username && !u.password;
        } catch { return false; }
      }),
  })
  .strict();
const file = z.object({
  id,
  title: z.string(),
  mime: z.string(),
  kind: z.string(),
  createdAt: z.string(),
});
export const resourcesResponse = z.object({
  files: z.array(file),
  documents: z.array(z.object({ id, title: z.string(), url: z.string() })),
});
export const storedFileResponse = file.extend({ base64: z.string() });
export const fieldworkContracts = [
  {
    operationId: "getDeviceVerifications",
    method: "get",
    path: "/executions/{id}/device-verifications",
    response: verificationResponse,
  },
  {
    operationId: "verifyDeviceQr",
    method: "post",
    path: "/executions/{id}/device-verifications",
    body: verifyInput,
    response: verificationResponse,
  },
  {
    operationId: "getDeviceResources",
    method: "get",
    path: "/devices/{id}/resources",
    query: z.object({ occurrenceId: id.optional() }),
    response: resourcesResponse,
  },
  {
    operationId: "addDeviceFile",
    method: "post",
    path: "/devices/{id}/files",
    body: fileInput,
    response: file,
  },
  {
    operationId: "addDeviceDocument",
    method: "post",
    path: "/devices/{id}/documents",
    body: documentInput,
    response: z.object({ id, title: z.string(), url: z.string() }),
  },
  {
    operationId: "getFieldFile",
    method: "get",
    path: "/field-files/{id}",
    response: storedFileResponse,
  },
] as const;
