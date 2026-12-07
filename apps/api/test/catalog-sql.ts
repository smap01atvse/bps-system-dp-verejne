import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { Identity } from "../src/auth";
import { businessDate } from "../src/assignment-range";
import { serializable } from "../src/transaction";
/** Real SQL suite; never substituted by an in-memory database. */
export async function verifyCatalogSql(db: Database, identity: Identity) {
  const admin = await db.user.findUniqueOrThrow({
    where: { tenantId_objectId: identity },
  });
  const management = new AdminService(db);
  const service = new CatalogService(db);
  const plant = await management.createPlant(identity, {
    code: "I105",
    name: "Catalog",
    timeZone: "UTC",
  });
  const foreign = await management.createPlant(identity, {
    code: "I105OTHER",
    name: "Other",
    timeZone: "UTC",
  });
  const location = await management.createLocation(identity, {
    plantId: foreign.id,
    code: "OTHER",
    name: "Other",
  });
  const people = [];
  for (const roleCode of [
    "OPERATOR",
    "SUPERVISOR",
    "TECHNICIAN",
    "MANAGER",
  ] as const) {
    const user = await management.createUser(identity, {
      objectId: randomUUID(),
      displayName: roleCode,
      roleCode,
      plantIds: [plant.id],
    });
    people.push(user);
  }
  const supervisor = people[1];
  assert.ok(supervisor);
  const supervisorIdentity = {
    tenantId: identity.tenantId,
    objectId: supervisor.objectId,
  };
  const device = await service.createDevice(supervisorIdentity, {
    plantId: plant.id,
    locationId: null,
    code: "D05",
    name: "Device",
  });
  await assert.rejects(
    service.createDevice(supervisorIdentity, {
      plantId: plant.id,
      locationId: location.id,
      code: "CROSS",
      name: "Cross",
    }),
  );
  await assert.rejects(service.devices(supervisorIdentity, foreign.id));
  const changed = await service.updateDevice(supervisorIdentity, device.id, {
    locationId: null,
    code: "D05",
    name: "Renamed",
    active: false,
    expectedVersion: device.version,
  });
  assert.equal(changed.qrIdentifier, device.qrIdentifier);
  assert.equal(changed.qrCode, device.qrCode);
  assert.equal(device.qrCode, "I10500001");
  const ownLocation = await management.createLocation(identity, {
    plantId: plant.id, code: "OWN", name: "Own location",
  });
  const moved = await service.updateDevice(supervisorIdentity, device.id, {
    locationId: ownLocation.id, code: changed.code, name: changed.name,
    active: changed.active, expectedVersion: changed.version,
  });
  assert.equal(moved.locationId, ownLocation.id);
  assert.equal(moved.plantId, plant.id);
  const cleared = await service.updateDevice(supervisorIdentity, device.id, {
    locationId: null, code: moved.code, name: moved.name,
    active: moved.active, expectedVersion: moved.version,
  });
  assert.equal(cleared.locationId, null);
  assert.equal(cleared.plantId, plant.id);
  await assert.rejects(service.updateDevice(supervisorIdentity, device.id, {
    locationId: location.id, code: cleared.code, name: cleared.name,
    active: cleared.active, expectedVersion: cleared.version,
  }));
  assert.equal((await db.device.findUniqueOrThrow({ where: { id: device.id } })).version, cleared.version);
  const pair = await Promise.all(["QR_A","QR_B"].map(code=>service.createDevice(supervisorIdentity,{
    plantId:plant.id,locationId:null,code,name:code,
  })));
  assert.equal(new Set(pair.map(d=>d.qrCode)).size,2);
  assert.deepEqual(pair.map(d=>d.qrCode).sort(),["I10500002","I10500003"]);
  await assert.rejects(
    service.updateDevice(supervisorIdentity, device.id, {
      locationId: null,
      code: "D05",
      name: "Stale",
      active: true,
      expectedVersion: device.version,
    }),
  );
  for (const user of people.filter(u=>u.roleCode!=="SUPERVISOR"))
    await assert.rejects(
      service.createGroup(
        { tenantId: identity.tenantId, objectId: user.objectId },
        { plantId: plant.id, code: randomUUID().slice(0, 8), name: "Denied" },
      ),
    );
  const group = await service.createGroup(supervisorIdentity, {
    plantId: plant.id,
    code: "G05",
    name: "Group",
  });
  const candidates = await service.performers(supervisorIdentity, group.id);
  assert.deepEqual(
    new Set(candidates.map((c) => c.roleCode)),
    new Set(["ADMIN", "OPERATOR", "SUPERVISOR", "TECHNICIAN", "MANAGER"]),
  );
  const today = businessDate(new Date(), "UTC");
  const shift = (n: number) => {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const body = {
    performerId: admin.id,
    fromDate: today,
    toDate: null,
    reason: "Initial",
    expectedGroupVersion: 1,
  };
  await service.replace(supervisorIdentity, group.id, body);
  const original = (await service.assignments(identity, group.id)).items[0];
  assert.ok(original);
  // Split future range, retain the original ID for an existing earlier execution.
  await db.dailyGroupExecution.create({
    data: {
      plantId: plant.id,
      taskGroupId: group.id,
      performerId: admin.id,
      assignmentId: original.id,
      businessDate: new Date(today + "T00:00:00Z"),
      groupName: group.name,
    },
  });
  await service.replace(
    { tenantId: identity.tenantId, objectId: people[2]!.objectId },
    group.id,
    {
      ...body,
      performerId: supervisor.id,
      fromDate: shift(1),
      toDate: shift(3),
      expectedGroupVersion: 2,
    },
  );
  const split = await service.assignments(identity, group.id);
  assert.equal(split.items.length, 3);
  assert.ok(split.items[0]);
  assert.equal(split.items[0].id, original.id);
  assert.equal(
    split.items[0].validToDate?.toISOString().slice(0, 10),
    shift(1),
  );
  await assert.rejects(
    service.replace(identity, group.id, { ...body, expectedGroupVersion: 3 }),
  );
  await assert.rejects(
    service.replace(identity, group.id, {
      ...body,
      fromDate: shift(-1),
      expectedGroupVersion: 3,
    }),
  );
  const before = await db.auditEvent.count();
  await assert.rejects(
    service.replace(identity, group.id, {
      ...body,
      fromDate: shift(5),
      expectedGroupVersion: 1,
    }),
  );
  assert.equal(await db.auditEvent.count(), before);
  // A direct write cannot rewrite a historical performer's identity or coverage.
  await assert.rejects(
    db.taskGroupAssignment.update({
      where: { id: original.id },
      data: { validToDate: new Date(today + "T00:00:00Z") },
    }),
  );
  const races = await Promise.allSettled([
    service.replace(identity, group.id, {
      ...body,
      fromDate: shift(5),
      expectedGroupVersion: 3,
    }),
    service.replace(identity, group.id, {
      ...body,
      fromDate: shift(5),
      performerId: supervisor.id,
      expectedGroupVersion: 3,
    }),
  ]);
  assert.equal(races.filter((r) => r.status === "fulfilled").length, 1);
  const rows = (await service.assignments(identity, group.id)).items;
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i - 1]!.validToDate);
    assert.ok(rows[i - 1]!.validToDate! <= rows[i]!.validFromDate);
  }
  // Start protocol fixture: the actual execution endpoint belongs to I1-07.
  // Race a locked start against today's reassignment; exactly one can succeed.
  const raceGroup = await service.createGroup(identity, {
    plantId: plant.id,
    code: "RACE05",
    name: "Race",
  });
  await service.replace(identity, raceGroup.id, body);
  const start = () =>
    serializable(db, async (tx) => {
      await tx.$queryRaw`SELECT id FROM dbo.Bootstrap WITH (UPDLOCK,HOLDLOCK) WHERE id=1`;
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${raceGroup.id}`;
      const assignment = await tx.taskGroupAssignment.findFirstOrThrow({
        where: {
          taskGroupId: raceGroup.id,
          validFromDate: { lte: new Date(today + "T00:00:00Z") },
          OR: [
            { validToDate: null },
            { validToDate: { gt: new Date(today + "T00:00:00Z") } },
          ],
        },
      });
      if (assignment.performerId !== admin.id)
        throw new Error("Reassigned before start");
      return tx.dailyGroupExecution.create({
        data: {
          plantId: plant.id,
          taskGroupId: raceGroup.id,
          performerId: admin.id,
          assignmentId: assignment.id,
          businessDate: new Date(today + "T00:00:00Z"),
          groupName: raceGroup.name,
        },
      });
    });
  const startRace = await Promise.allSettled([
    start(),
    service.replace(identity, raceGroup.id, {
      ...body,
      performerId: supervisor.id,
      expectedGroupVersion: 2,
    }),
  ]);
  assert.equal(startRace.filter((r) => r.status === "fulfilled").length, 1);
}
