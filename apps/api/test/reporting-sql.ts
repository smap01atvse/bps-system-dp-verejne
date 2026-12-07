import { BadRequestException, ConflictException } from '@nestjs/common';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Database } from '../src/database';
import { Identity } from '../src/auth';
import { ReportingService } from '../src/reporting/service';
import { dispatchSharePoint } from '../src/reporting/sharepoint';
/** Runs only as part of the fresh, isolated SQL suite; never calls real Graph. */
export async function verifyReportingSql(db: Database, admin: Identity) {
    const plant = await db.plant.findUniqueOrThrow({ where: { code: 'I3REV' } }), device = await db.device.findFirstOrThrow({ where: { plantId: plant.id } }), report = await db.inspection.findFirstOrThrow({ where: { plantId: plant.id } }), day = report.businessDate.toISOString().slice(0, 10), s = new ReportingService(db, { now: () => new Date(day + 'T12:00:00Z') });
    const technician = await db.user.findFirstOrThrow({ where: { displayName: 'I3 technician' } }), operator = await db.user.findFirstOrThrow({ where: { displayName: 'I3 operator' } }), outside = await db.user.findFirstOrThrow({ where: { displayName: 'I3 outside' } });
    const as = (u: typeof technician) => ({ tenantId: u.tenantId, objectId: u.objectId });
    const input = { plantId: plant.id, deviceId: device.id, title: 'SQL nástěnka', text: 'Pozor na řemen.', priority: 'WARNING', state: 'PUBLISHED', validFrom: day + 'T00:00:00Z', validUntil: day + 'T23:59:00Z' };
    await assert.rejects(s.saveNotice(as(operator), input));
    await assert.rejects(s.saveNotice(as(outside), input));
    const notice = await s.saveNotice(as(technician), input);
    assert.equal((await s.notices(as(operator), { plantId: plant.id })).items.length, 1);
    // DTO validation throws synchronously, before a transaction/promise exists.
    assert.throws(() => s.saveNotice(as(technician), { ...input, expectedVersion: 0 }, notice.id), BadRequestException);
    // A positive but stale version passes DTO validation and fails inside the transaction.
    await assert.rejects(s.saveNotice(as(technician), { ...input, expectedVersion: 2 }, notice.id), ConflictException);
    await s.saveNotice(as(technician), { ...input, state: 'ARCHIVED', expectedVersion: 1 }, notice.id);
    assert.equal((await s.notices(as(operator), { plantId: plant.id })).items.length, 0);
    await assert.rejects(db.notice.update({ where: { id: notice.id }, data: { title: 'forged', version: { increment: 1 } } }));
    await assert.rejects(db.notice.delete({ where: { id: notice.id } }));
    const serviceDay = (await db.serviceInspection.findFirstOrThrow({ where: { plantId: plant.id }, orderBy: { createdAt: 'asc' } })).createdAt.toISOString().slice(0, 10);
    const query = { plantId: plant.id, from: serviceDay < day ? serviceDay : day, to: serviceDay > day ? serviceDay : day }, summary = await s.report(admin, query);
    assert.equal(summary.documented, 4);
    assert.equal(summary.outcomes.INFO, 1);
    assert.equal(summary.repairedInPeriod, 2);const filtered=await s.report(admin,{...query,outcome:'MINOR'});assert.equal(filtered.documented,1);assert.equal(filtered.repairedInPeriod,1);
    await assert.rejects(s.report(as(operator), query));
    await assert.rejects(s.createExport(as(technician), { id: randomUUID(), mode: 'MATRIX', query }));
    const dto = { id: randomUUID(), mode: 'MATRIX', query }, first = await s.createExport(admin, dto), again = await s.createExport(admin, dto);
    assert.deepEqual(again, first);
    const bytes = await s.download(admin, first.id);
    assert.ok(Buffer.from(bytes.base64, 'base64').length > 1000);
    assert.equal(bytes.sha256, first.sha256);
    await assert.rejects(s.createExport(admin, { ...dto, mode: 'DETAIL' }));
    await assert.rejects(db.exportArtifact.update({ where: { id: first.id }, data: { filename: 'forged' } }));
    await assert.rejects(db.exportArtifact.delete({ where: { id: first.id } }));
    const previous = { SP_TENANT_ID: process.env.SP_TENANT_ID, SP_CLIENT_ID: process.env.SP_CLIENT_ID, SP_CLIENT_SECRET: process.env.SP_CLIENT_SECRET, SP_TARGETS_JSON: process.env.SP_TARGETS_JSON };
    try {
        Object.assign(process.env, { SP_TENANT_ID: admin.tenantId, SP_CLIENT_ID: randomUUID(), SP_CLIENT_SECRET: 'isolated-fake-secret', SP_TARGETS_JSON: JSON.stringify({ [plant.id]: { driveId: 'test-drive', folderId: 'test-folder' } }) });
        const queued = await s.send(admin, first.id);
        assert.deepEqual(await s.send(admin, first.id), queued);
        let transfers = 0;
        const result = await dispatchSharePoint(db, process.env, async () => { transfers++; return { remoteItemId: 'test-item', webUrl: 'https://efg001.sharepoint.com/test-only' }; });
        assert.equal(result.delivered, 1);
        assert.equal(transfers, 1);
        await dispatchSharePoint(db, process.env, async () => { throw Error('No second transfer allowed'); });
        assert.equal(await db.sharePointAttempt.count({ where: { deliveryId: queued.id } }), 1);
        await assert.rejects(db.sharePointAttempt.deleteMany({ where: { deliveryId: queued.id } }));
        await assert.rejects(db.sharePointDelivery.update({ where: { id: queued.id }, data: { state: 'PENDING' } }));
        const manager = await db.user.findFirstOrThrow({ where: { displayName: 'I3 manager' } }), second = await s.createExport(as(manager), { id: randomUUID(), mode: 'DETAIL', query });
        await s.send(as(manager), second.id);
        await db.userPlant.update({ where: { userId_plantId: { userId: manager.id, plantId: plant.id } }, data: { active: false } });
        const stopped = await dispatchSharePoint(db, process.env, async () => { throw Error('Revoked BPS must not transfer'); });
        assert.equal(stopped.suppressed, 1);
        await db.userPlant.update({ where: { userId_plantId: { userId: manager.id, plantId: plant.id } }, data: { active: true } });
    }
    finally {
        for (const [k, v] of Object.entries(previous))
            if (v === undefined)
                delete process.env[k];
            else
                process.env[k] = v;
    }
}
