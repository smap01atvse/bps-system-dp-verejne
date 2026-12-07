import {reportingContracts} from "./reporting/contracts";
import { serviceContracts } from "./service/contracts";
import { fieldworkContracts } from "./fieldwork/contracts";
import { auditContracts } from "./audit/audit";
import { inspectionContracts } from "./inspections/contracts";
import { readingContracts } from "./readings/contracts";
import { executionContracts } from "./executions/contracts";
import { taskContracts } from "./tasks/contracts";
import { z } from "zod";
import { roles } from "./roles";
export const idSchema = z.uuid();
const name = z.string().trim().min(1).max(160);
const code = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{1,32}$/);
const version = z.number().int().positive();
const zone = z
  .string()
  .max(80)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  });
export const plantInput = z.object({ code, name, timeZone: zone }).strict();
export const plantUpdate = plantInput
  .extend({ active: z.boolean(), expectedVersion: version })
  .strict();
export const locationInput = z
  .object({ plantId: idSchema, code, name })
  .strict();
export const locationUpdate = z
  .object({ code, name, active: z.boolean(), expectedVersion: version })
  .strict();
export const userInput = z
  .object({
    objectId: idSchema,
    displayName: name,
    roleCode: z.enum(roles),
    plantIds: z
      .array(idSchema)
      .max(100)
      .refine((v) => new Set(v).size === v.length),
  })
  .strict();
export const userUpdate = z
  .object({
    displayName: name,
    roleCode: z.enum(roles),
    active: z.boolean(),
    expectedVersion: version,
  })
  .strict();
export const membershipInput = z
  .object({ active: z.boolean(), expectedVersion: version })
  .strict();

const plant = z.object({
  id: idSchema,
  code: z.string(),
  name: z.string(),
  timeZone: z.string(),
  active: z.boolean(),
  version: z.number().int(),
});
const location = plant.omit({ timeZone: true }).extend({ plantId: idSchema });
const storedUser = z.object({
  id: idSchema,
  tenantId: idSchema,
  objectId: idSchema,
  displayName: z.string(),
  roleCode: z.enum(roles),
  active: z.boolean(),
  version: z.number().int(),
});
const membership = z.object({
  userId: idSchema,
  plantId: idSchema,
  active: z.boolean(),
});
const listedUser = storedUser.omit({ tenantId: true }).extend({
  editable: z.boolean(),
  memberships: z.array(membership.omit({ userId: true })),
});
export const deviceInput = z
  .object({ plantId: idSchema, locationId: idSchema.nullable(), code, name,
    qrCode: z.string().trim().min(1).max(40).optional() })
  .strict();
export const deviceUpdate = deviceInput
  .omit({ plantId: true })
  .extend({ active: z.boolean(), expectedVersion: version,
    qrChangeReason: z.string().trim().min(1).max(1000).optional() })
  .strict();
export const groupInput = z.object({ plantId: idSchema, code, name }).strict();
export const groupUpdate = groupInput
  .omit({ plantId: true })
  .extend({ active: z.boolean(), expectedVersion: version })
  .strict();
const date = z.iso.date();
export const assignmentInput = z
  .object({
    performerId: idSchema,
    fromDate: date,
    toDate: date.nullable(),
    reason: z.string().trim().min(1).max(1000),
    expectedGroupVersion: version,
  })
  .strict()
  .refine((v) => !v.toDate || v.toDate > v.fromDate);
const device = location.extend({
  locationId: idSchema.nullable(),
  qrIdentifier: idSchema,
  qrCode: z.string().nullable(),
});
const group = location;
const assignment = z.object({
  id: idSchema,
  plantId: idSchema,
  taskGroupId: idSchema,
  performerId: idSchema,
  validFromDate: z.string(),
  validToDate: z.string().nullable(),
  createdBy: idSchema,
  createdAt: z.string(),
  version: z.number().int(),
});
export const apiContracts = [
  ...serviceContracts,
  ...reportingContracts,
  ...fieldworkContracts,
  ...auditContracts,
  ...taskContracts,
  ...inspectionContracts,
  ...readingContracts,
  ...executionContracts,
  {
    operationId: "listDevices",
    method: "get",
    path: "/devices",
    query: z.object({ plantId: idSchema }),
    response: z.array(device),
  },
  {
    operationId: "createDevice",
    method: "post",
    path: "/devices",
    body: deviceInput,
    response: device,
  },
  {
    operationId: "updateDevice",
    method: "patch",
    path: "/devices/{id}",
    body: deviceUpdate,
    response: device,
  },
  {
    operationId: "listTaskGroups",
    method: "get",
    path: "/task-groups",
    query: z.object({ plantId: idSchema }),
    response: z.array(group),
  },
  {
    operationId: "createTaskGroup",
    method: "post",
    path: "/task-groups",
    body: groupInput,
    response: group,
  },
  {
    operationId: "updateTaskGroup",
    method: "patch",
    path: "/task-groups/{id}",
    body: groupUpdate,
    response: group,
  },
  {
    operationId: "listAssignments",
    method: "get",
    path: "/task-groups/{id}/assignments",
    response: z.object({
      groupVersion: z.number().int(),
      timeZone: z.string(),
      today: date,
      items: z.array(assignment),
    }),
  },
  {
    operationId: "listPerformers",
    method: "get",
    path: "/task-groups/{id}/performers",
    response: z.array(
      z.object({
        id: idSchema,
        displayName: z.string(),
        roleCode: z.enum(roles),
      }),
    ),
  },
  {
    operationId: "replaceAssignmentRange",
    method: "put",
    path: "/task-groups/{id}/assignment-range",
    body: assignmentInput,
    response: z.object({ groupVersion: z.number().int() }),
  },
  {
    operationId: "getMe",
    method: "get",
    path: "/me",
    response: z.object({
      id: idSchema,
      displayName: z.string(),
      roleCode: z.enum(roles),
      plantIds: z.array(idSchema),
      plants: z.array(plant),
    }),
  },
  {
    operationId: "listPlants",
    method: "get",
    path: "/plants",
    response: z.array(plant),
  },
  {
    operationId: "createPlant",
    method: "post",
    path: "/plants",
    body: plantInput,
    response: plant,
  },
  {
    operationId: "updatePlant",
    method: "patch",
    path: "/plants/{id}",
    body: plantUpdate,
    response: plant,
  },
  {
    operationId: "listLocations",
    method: "get",
    path: "/locations",
    query: z.object({ plantId: idSchema }),
    response: z.array(location),
  },
  {
    operationId: "createLocation",
    method: "post",
    path: "/locations",
    body: locationInput,
    response: location,
  },
  {
    operationId: "updateLocation",
    method: "patch",
    path: "/locations/{id}",
    body: locationUpdate,
    response: location,
  },
  {
    operationId: "listUsers",
    method: "get",
    path: "/users",
    query: z.object({
      page: z.number().int().positive().optional(),
      plantId: idSchema.optional(),
    }),
    response: z.object({
      page: z.number().int(),
      total: z.number().int(),
      items: z.array(listedUser),
    }),
  },
  {
    operationId: "createUser",
    method: "post",
    path: "/users",
    body: userInput,
    response: storedUser,
  },
  {
    operationId: "updateUser",
    method: "patch",
    path: "/users/{id}",
    body: userUpdate,
    response: storedUser,
  },
  {
    operationId: "updateMembership",
    method: "patch",
    path: "/users/{id}/plants/{plantId}",
    body: membershipInput,
    response: membership.extend({ version: z.number().int() }),
  },
] as const;
