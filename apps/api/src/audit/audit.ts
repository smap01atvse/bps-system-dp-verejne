import {
  Controller,
  Get,
  Injectable,
  Query,
  Req,
  ForbiddenException,
} from "@nestjs/common";
import { z } from "zod";
import { Database } from "../database";
import { AuthRequest, Identity } from "../auth";
import { domainTransaction, accessiblePlant, parse } from "../domain-context";
export const auditQuery = z
  .object({
    plantId: z.uuid().optional(),
    page: z.coerce.number().int().positive().max(100000).optional(),
  })
  .strict();
const operational = [
  "DEVICE_CREATED",
  "DEVICE_UPDATED",
  "GROUP_CREATED",
  "GROUP_UPDATED",
  "ASSIGNMENT_RANGE_REPLACED",
  "TASK_CREATED",
  "TASK_VERSION_PUBLISHED",
  "TASK_SCHEDULED_TOMORROW",
  "EXECUTION_STARTED",
  "EXECUTION_DRAFT_SAVED",
  "EXECUTION_RESULTS_CLEARED",
  "EXECUTION_READY",
  "EXECUTION_REOPENED",
  "INSPECTION_SUBMITTED",
  "READING_CREATED",
  "READING_CORRECTED",
];
export const auditContracts = [
  {
    operationId: "listAudit",
    method: "get",
    path: "/audit",
    query: auditQuery,
    response: z.object({
      page: z.number().int(),
      total: z.number().int(),
      items: z.array(
        z.object({
          id: z.uuid(),
          action: z.string(),
          entityId: z.uuid(),
          actor: z.string(),
          requestId: z.uuid().nullable(),
          occurredAt: z.string(),
          beforeJson: z.string().nullable(),
          afterJson: z.string().nullable(),
        }),
      ),
    }),
  },
] as const;
@Injectable()
export class AuditService {
  constructor(private readonly db: Database) {}
  list(identity: Identity, input: unknown) {
    const q = parse(auditQuery, input),
      page = q.page ?? 1;
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      if (!["ADMIN", "MANAGER", "SUPERVISOR"].includes(a.roleCode))
        throw new ForbiddenException();
      if (!q.plantId && a.roleCode !== "ADMIN") throw new ForbiddenException();
      const plant = q.plantId
        ? await accessiblePlant(tx, a, q.plantId)
        : undefined;
      const where = {
        ...(plant ? { plantId: plant.id } : {}),
        ...(a.roleCode === "SUPERVISOR" ? { action: { in: operational } } : {}),
      };
      const [total, items] = await Promise.all([
        tx.auditEvent.count({ where }),
        tx.auditEvent.findMany({
          where,
          orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * 25,
          take: 25,
          select: {
            id: true,
            action: true,
            entityId: true,
            actor: true,
            requestId: true,
            occurredAt: true,
            beforeJson: true,
            afterJson: true,
          },
        }),
      ]);
      return {
        page,
        total,
        items: items.map((i) => ({
          ...i,
          occurredAt: i.occurredAt.toISOString(),
        })),
      };
    });
  }
}
@Controller("audit")
export class AuditController {
  constructor(private readonly service: AuditService) {}
  @Get() list(@Req() r: AuthRequest, @Query() q: unknown) {
    return this.service.list(r.identity, q);
  }
}
