import { BadRequestException, ConflictException } from '@nestjs/common';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { memoryDb } from './service-test-db';
import { ReportingService, mayManageNotice, requireReport } from '../src/reporting/service';
import { reportingData } from '../src/reporting/data';
import { reportWorkbook, ExportRow } from '../src/reporting/workbook';
import { dispatchSharePoint, graphSharePoint, sharePointConfig } from '../src/reporting/sharepoint';
import { mailTemplate, publicAppUrl } from '../src/service/mail-template';
test('notice publishing enforces role, BPS, validity, optimistic version and immutable archive', async () => {
    const m = memoryDb(), now = new Date('2026-11-29T12:00:00Z'), s = new ReportingService(m.db, { now: () => now });
    const dto = { plantId: m.plant.id, deviceId: m.device.id, title: 'Řemen', text: 'Pozor na napnutí.', priority: 'WARNING', state: 'DRAFT', validFrom: '2026-11-29T10:00:00Z', validUntil: '2026-11-30T10:00:00Z' };
    await assert.rejects(s.saveNotice(m.operator, dto));
    await assert.rejects(s.saveNotice(m.outside, dto));
    const { id } = await s.saveNotice(m.technician, dto);
    assert.throws(() => s.saveNotice(m.technician, { ...dto, expectedVersion: 0 }, id), BadRequestException);
    await assert.rejects(s.saveNotice(m.technician, { ...dto, expectedVersion: 2 }, id), ConflictException);
    assert.equal((await s.notices(m.operator, { plantId: m.plant.id })).items.length, 0);
    await assert.rejects(s.notices(m.operator, { plantId: m.plant.id, archive: 'true' }));
    await s.saveNotice(m.technician, { ...dto, state: 'PUBLISHED', expectedVersion: 1 }, id);
    assert.equal((await s.notices(m.operator, { plantId: m.plant.id })).items[0]!.title, 'Řemen');
    await assert.rejects(s.saveNotice(m.supervisor, { ...dto, expectedVersion: 1 }, id));
    await s.saveNotice(m.supervisor, { ...dto, state: 'ARCHIVED', expectedVersion: 2 }, id);
    assert.equal((await s.notices(m.operator, { plantId: m.plant.id })).items.length, 0);
    await assert.rejects(s.saveNotice(m.technician, { ...dto, state: 'PUBLISHED', expectedVersion: 3 }, id));
    for(let n=0;n<210;n++)m.rows.notice!.push({...m.rows.notice![0],id:randomUUID(),state:'ARCHIVED'});const archivePage=await s.notices(m.technician,{plantId:m.plant.id,archive:'true',page:2});assert.equal(archivePage.items.length,50);assert.equal(archivePage.hasMore,true);
    assert.equal(mayManageNotice({ id: 'u', roleCode: 'TECHNICIAN', plantIds: [] }), true);
    assert.throws(() => requireReport({ id: 'u', roleCode: 'TECHNICIAN', plantIds: [] }));
    assert.throws(() => requireReport({ id: 'u', roleCode: 'SUPERVISOR', plantIds: [] }, true));
});
test('reporting preserves original and assessed outcomes and counts repairs once across attempts', async () => {
    const m = memoryDb(), oid = m.occurrenceId, reportId = m.inspectionId;
    m.rows.inspection![0] = { id: reportId, plantId: m.plant.id, businessDate: new Date('2026-11-29'), performerName: 'Operátor', submittedAt: new Date() };
    m.rows.taskOccurrence![0] = { id: oid, plantId: m.plant.id, taskId: randomUUID(), taskGroupId: 'g', deviceId: m.device.id, businessDate: new Date('2026-11-29'), deviceName: 'Motor', scheduleDeferrals: [], taskVersion: { name: 'Řemen', unit: null }, inspectionResult: { outcome: 'MINOR', comment: 'Zvuk', numericValue: null, deviceReading: null, observedAt: new Date('2026-11-29T09:00:00Z') }, dailyGroupExecution: { inspectionId: reportId, groupName: 'Hala' } };
    m.rows.reportReview!.push({ id: 'review', inspectionId: reportId, revision: 1, assessmentsJson: JSON.stringify([{ occurrenceId: oid, outcome: 'MAJOR', serviceMode: 'EXTERNAL', comment: 'Výrobce' }]) });
    m.rows.confirmedFault!.push({ id: 'fault', plantId: m.plant.id, occurrenceId: oid, state: 'CLOSED' });
    m.rows.serviceInspection!.push({ id: 'service1', plantId: m.plant.id, createdAt: new Date('2026-11-29T10:00:00Z'), actorName: 'Technik' }, { id: 'service2', plantId: m.plant.id, createdAt: new Date('2026-11-29T12:00:00Z'), actorName: 'Technik' });
    m.rows.serviceInspectionItem!.push({ faultId: 'fault', serviceInspectionId: 'service1', repaired: false, serviceMode: 'EXTERNAL', note: 'Čeká' }, { faultId: 'fault', serviceInspectionId: 'service2', repaired: true, serviceMode: 'EXTERNAL', note: 'Hotovo' });
    const { summary, rows, services } = await reportingData(m.db as never, { plantId: m.plant.id, from: '2026-11-29', to: '2026-11-29' }, m.plant);
    assert.deepEqual(summary.outcomes, { OK: 0, MINOR: 1, MAJOR: 0, INFO: 0 });
    assert.equal(summary.repairedInPeriod, 1);
    assert.equal(summary.openServiceNow, 0);
    assert.equal(rows[0]!.outcome, 'MINOR');
    assert.equal(rows[0]!.assessment, 'MAJOR');
    assert.equal(services.length, 2);
    const filtered=await reportingData(m.db as never,{plantId:m.plant.id,from:'2026-11-29',to:'2026-11-29',outcome:'MAJOR'},m.plant);assert.equal(filtered.rows.length,0);assert.equal(filtered.summary.repairedInPeriod,0);assert.equal(filtered.summary.reports,0);
});
test('server workbook opens as genuine XLSX and literal strings cannot become Excel formulas', () => {
    const row: ExportRow = { occurrenceId: 'o', taskId: 't', date: '2026-11-29', group: 'Hala', device: 'Motor', task: 'Řemen', outcome: 'MINOR', value: '0', unit: 'bar', comment: '=HYPERLINK("evil")', performer: 'Technik', reportId: 'r', completedAt: '2026-11-29T10:00:00Z', assessment: 'MAJOR', serviceMode: 'EXTERNAL' };
    const data = reportWorkbook({ plantName: 'Rapotín', timeZone: 'Europe/Prague', from: '2026-11-29', to: '2026-11-30', createdAt: new Date().toISOString(), mode: 'MATRIX' }, [row, { ...row, occurrenceId: 'o2', performer: 'Druhý', comment: 'další záznam' }], []);
    const files = new Map<string, string>();
    let offset = 0;
    while (data.readUInt32LE(offset) === 0x04034b50) {
        const length = data.readUInt32LE(offset + 18), nameLength = data.readUInt16LE(offset + 26), extra = data.readUInt16LE(offset + 28), start = offset + 30 + nameLength + extra;
        files.set(data.subarray(offset + 30, offset + 30 + nameLength).toString(), inflateRawSync(data.subarray(start, start + length)).toString());
        offset = start + length;
    }
    assert.ok(files.has('[Content_Types].xml'));
    assert.match(files.get('xl/worksheets/sheet3.xml')!, /t="inlineStr"><is><t xml:space="preserve">=HYPERLINK/);
    assert.match(files.get('xl/worksheets/sheet2.xml')!, /Technik\nDruhý/);
    assert.match(files.get('xl/worksheets/sheet2.xml')!, /topLeftCell="C3"/);
    assert.ok(![...files.values()].some(xml => xml.includes('<f>')));
});
function graphFixture() { const tenant = randomUUID(), env = { SP_TENANT_ID: tenant, SP_CLIENT_ID: randomUUID(), SP_CLIENT_SECRET: 'secret', SP_TARGETS_JSON: '{}' }, data = Buffer.from('xlsx-test'), job = { driveId: 'drive', folderId: 'folder', filename: 'id.xlsx', data, sha256: createHash('sha256').update(data).digest('hex') }; return { tenant, env, job }; }
test('SharePoint upload uses conflict=fail and validates its upload destination', async () => {
    const { env, job } = graphFixture();
    const calls: {
        url: string;
        init?: RequestInit;
    }[] = [];
    const fake = (async (url: URL | RequestInfo, init?: RequestInit) => { const path = String(url); calls.push({ url: path, init }); if (path.includes('oauth2'))
        return Response.json({ access_token: 'token' }); if (path.endsWith('createUploadSession')) {
        assert.equal(JSON.parse(String(init?.body)).item['@microsoft.graph.conflictBehavior'], 'fail');
        return Response.json({ uploadUrl: 'https://efg001.sharepoint.com/upload' });
    } if (init?.method === 'PUT') {
        assert.equal(init.headers && 'Authorization' in init.headers, false);
        return Response.json({ id: 'remote', size: job.data.length, webUrl: 'https://efg001.sharepoint.com/site/file.xlsx' }, { status: 201 });
    } return new Response(null, { status: 404 }); }) as typeof fetch;
    const result = await graphSharePoint(env, fake)(job);
    assert.equal(result.remoteItemId, 'remote');
    assert.equal(calls.length, 4);
    const bad = (async (url: URL | RequestInfo) => String(url).includes('oauth2') ? Response.json({ access_token: 't' }) : String(url).endsWith('createUploadSession') ? Response.json({ uploadUrl: 'https://attacker.invalid/upload' }) : new Response(null, { status: 404 })) as typeof fetch;
    await assert.rejects(graphSharePoint(env, bad)(job), /SP_UNTRUSTED_UPLOAD_URL/);
});
test('SharePoint uncertain replay checks existing bytes and rejects conflicting remote content', async () => {
    const { env, job } = graphFixture();
    let content = job.data;
    const fake = (async (url: URL | RequestInfo, init?: RequestInit) => { assert.notEqual(init?.method, 'PUT'); if (String(url).includes('oauth2'))
        return Response.json({ access_token: 't' }); if (String(url).endsWith('/content'))
        return new Response(content); return Response.json({ id: 'same', size: job.data.length, webUrl: 'https://efg001.sharepoint.com/file' }); }) as typeof fetch;
    assert.equal((await graphSharePoint(env, fake)(job)).remoteItemId, 'same');
    content = Buffer.from('different');
    await assert.rejects(graphSharePoint(env, fake)(job), /SP_REMOTE_CONFLICT/);
    assert.throws(() => sharePointConfig({}), /SHAREPOINT_CONFIG_INVALID/);
});
test('SharePoint worker rechecks access and records failed and successful attempts', async () => {
    const m = memoryDb(), { env, job } = graphFixture(), user = m.rows.user![1]!;
    user.roleCode = 'MANAGER';
    env.SP_TENANT_ID = user.tenantId;
    env.SP_TARGETS_JSON = JSON.stringify({ [m.plant.id]: { driveId: 'drive', folderId: 'folder' } });
    const exportId = randomUUID(), id = randomUUID();
    m.rows.exportArtifact!.push({ id: exportId, plantId: m.plant.id, ...job });
    const row = { id, exportId, plantId: m.plant.id, actorId: user.id, driveId: 'drive', folderId: 'folder', state: 'PENDING', attempts: 0, nextAttemptAt: new Date(0), createdAt: new Date() };
    m.rows.sharePointDelivery!.push(row);
    const first = await dispatchSharePoint(m.db, env, async () => { throw new Error('secret Graph body'); });
    assert.equal(first.failed, 1);
    assert.equal(m.rows.sharePointAttempt![0]!.errorCode, 'SP_TRANSPORT_FAILED');
    await dispatchSharePoint(m.db, env, async () => ({ remoteItemId: 'item', webUrl: 'https://efg001.sharepoint.com/file' }), () => new Date(Date.now() + 600000));
    assert.equal(row.state, 'DELIVERED');
    assert.equal(m.rows.sharePointAttempt!.length, 2);
    assert.deepEqual(m.rows.sharePointAttempt!.map(a => a.attempt), [1, 2]);
    m.rows.sharePointDelivery!.push({ ...row, id: randomUUID(), state: 'PENDING', attempts: 0, nextAttemptAt: new Date(0) });
    user.active = false;
    let sends = 0;
    await dispatchSharePoint(m.db, env, async () => { sends++; return { remoteItemId: 'bad', webUrl: 'https://efg001.sharepoint.com/file' }; });
    assert.equal(sends, 0);
    assert.equal(m.rows.sharePointDelivery!.at(-1)!.state, 'SUPPRESSED');
});
test('contextual email escapes HTML and links only to validated application origins', () => {
    const context = { plantId: randomUUID(), plantName: 'BPS <script>', timeZone: 'Europe/Prague', occurredAt: '2026-11-29T12:00:00Z', sourceId: randomUUID(), summary: 'Opraveno: 1/2.' }, mail = mailTemplate({ kind: 'REPAIR_RECORDED', eventId: 'event', context }, publicAppUrl('https://bps.example.invalid/'));
    assert.match(mail.subject, /Odeslána servisní inspekce/);
    assert.ok(mail.html.includes('&lt;script&gt;'));
    assert.ok(!mail.html.includes('<script>'));
    assert.ok(mail.html.includes('serviceInspectionId='));
    assert.ok(mail.text.includes('1/2'));
    assert.throws(() => publicAppUrl('javascript:alert(1)'));
    assert.throws(() => publicAppUrl(undefined, true));
});
