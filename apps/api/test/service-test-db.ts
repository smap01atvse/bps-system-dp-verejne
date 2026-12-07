// Deterministic dependency double for application tests. Does not emulate SQL locks/DDL.
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export function memoryDb() {
  const plant = {
      id: randomUUID(),
      active: true,
      name: "BPS",
      timeZone: "Europe/Prague",
    },
    device = {
      id: randomUUID(),
      plantId: plant.id,
      active: true,
      name: "Čerpadlo",
    };
  const tenantId = randomUUID();
  const rows: Record<string, Row[]> = {};
  const users = ["OPERATOR", "SUPERVISOR", "TECHNICIAN", "OPERATOR"].map(
    (roleCode, i) => ({
      id: randomUUID(),
      tenantId,
      objectId: randomUUID(),
      roleCode,
      displayName: roleCode,
      active: true,
      userPlants:
        i === 3
          ? []
          : [{ plantId: plant.id, active: true, plant: { active: true } }],
    }),
  );
  const inspectionId = randomUUID(),
    occurrenceId = randomUUID();
  function matches(row: Row, w: Row = {}): boolean {
    return Object.entries(w).every(([key, v]) => {
      if (v === undefined) return true;
      if (key === "OR") return (v as Row[]).some((p) => matches(row, p));
      const x = row[key];
      if (v && typeof v === "object" && !(v instanceof Date)) {
        if ("some" in v)
          return Array.isArray(x) && x.some((r: Row) => matches(r, v.some));
        if ("in" in v) return v.in.includes(x);
        if ("not" in v) return x !== v.not;
        if ("none" in v) return Array.isArray(x) && !x.some((r:Row)=>matches(r,v.none));
        if ("gte" in v && "lte" in v) return x>=v.gte && x<=v.lte;
        if ("gte" in v && "lt" in v) return x>=v.gte && x<v.lt;
        if ("gte" in v) return x>=v.gte;
        if ("gt" in v) return x > v.gt;
        if ("lt" in v) return x != null && x < v.lt;
        if ("lte" in v) return x <= v.lte;
        return !!x && matches(x, v);
      }
      return x instanceof Date && v instanceof Date
        ? x.getTime() === v.getTime()
        : x === v;
    });
  }
  const tx: Row = { $queryRaw: async () => [] };
  for (const name of [
    "notice", "exportArtifact", "sharePointDelivery", "sharePointAttempt",
    "user",
    "plant",
    "device",
    "confirmedFault",
    "serviceInspection",
    "serviceInspectionItem",
    "fault",
    "faultEvent",
    "serviceRequest",
    "repairRecord",
    "faultPhoto",
    "reportReview",
    "notificationEvent",
    "notificationDelivery",
    "notificationAttempt",
    "auditEvent",
    "inspection",
    "taskOccurrence",
    "taskGroupAssignment",
  ]) {
    rows[name] = [];
    const list = (q: Row = {}) => {
      let a = rows[name]!.filter((r) => matches(r, q.where));
      if (q.orderBy) {
        for (const o of [
          ...(Array.isArray(q.orderBy) ? q.orderBy : [q.orderBy]),
        ].reverse()) {
          const [k, d] = Object.entries(o)[0]!;
          a = a.toSorted(
            (x, y) =>
              (x[k] > y[k] ? 1 : x[k] < y[k] ? -1 : 0) *
              (d === "desc" ? -1 : 1),
          );
        }
      }
      return a.slice(q.skip ?? 0, q.take ? (q.skip ?? 0) + q.take : undefined);
    };
    tx[name] = {
      findMany: async (q: Row) => list(q),
      findFirst: async (q: Row) => list(q)[0] ?? null,
      findUnique: async (q: Row) =>
        list({ where: q.where.tenantId_objectId ?? q.where })[0] ?? null,
      findUniqueOrThrow: async (q: Row) => {
        const r = list(q)[0];
        if (!r) throw new Error("Missing test record");
        return r;
      },
      count: async (q: Row) => list(q).length,
      create: async (q: Row) => {
        const r = {
          id: randomUUID(),
          createdAt: new Date(),
          version: 1,
          state: name === "fault" ? "REPORTED" : name === "confirmedFault" ? "OPEN" : "PENDING",
          attempts: 0,
          nextAttemptAt: new Date(),
          occurrenceId: null,
          assigneeId: null,
          externalCompany: null,
          ...q.data,
        };
        rows[name]!.push(r);
        return r;
      },
      update: async (q: Row) => {
        const r = list({ where: q.where })[0];
        if (!r) throw new Error("Version conflict");
        for (const [k, v] of Object.entries(q.data))
          r[k] =
            v && typeof v === "object" && "increment" in v
              ? r[k] + v.increment
              : v;
        return r;
      },
      updateMany: async (q:Row) => {
        const selected=list({where:q.where});
        for(const r of selected)for(const [k,v] of Object.entries(q.data))r[k]=v&&typeof v==='object'&&'increment'in v?r[k]+v.increment:v;
        return {count:selected.length};
      },
    };
  }
  rows.user = users;
  rows.plant = [plant];
  rows.device = [device];
  rows.inspection = [
    {
      id: inspectionId,
      plantId: plant.id,
      original: "untouched",
      performerId:users[0]!.id,performerName:users[0]!.displayName,
      dailyGroupExecutions: [{ performerId: users[0]!.id }],
    },
  ];
  rows.taskOccurrence = [
    { id: occurrenceId, plantId:plant.id,taskGroupId:randomUUID(),deviceId:device.id,deviceName:device.name,scheduleDeferrals:[],taskVersion:{name:"Řemen",unit:null},inspectionResult:{outcome:"MINOR",comment:"Hluk",numericValue:null,deviceReading:null}, dailyGroupExecution: { inspectionId } },
  ];
  const db = {
    ...tx,
    $transaction: async (fn: (tx: Row) => unknown) => {const before=structuredClone(rows);try{return await fn(tx);}catch(e){for(const key of Object.keys(rows))rows[key]=before[key]!;throw e;}},
  } as unknown as Database;
  const identity = (i: number) => ({ tenantId, objectId: users[i]!.objectId });
  return {
    db,
    rows,
    plant,
    device,
    inspectionId,
    occurrenceId,
    operator: identity(0),
    supervisor: identity(1),
    technician: identity(2),
    outside: identity(3),
    techId: users[2]!.id as string,
    supervisorId: users[1]!.id as string,
  };
}
