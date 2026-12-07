import { Body, Controller, Get, Post, Patch, Param, Query, Req, Injectable, ForbiddenException, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Database } from '../database';
import { Clock } from '../clock';
import { AuthRequest, Identity } from '../auth';
import { Actor } from '../policy';
import { accessiblePlant, audit, domainTransaction, parse } from '../domain-context';
import { noticeInput, noticeQuery, noticeUpdate, reportingQuery, exportInput } from './contracts';
import { date, reportingData } from './data';
import { reportWorkbook } from './workbook';
import { sharePointConfig } from './sharepoint';
export function mayManageNotice(a: Actor) { return ['ADMIN', 'SUPERVISOR', 'TECHNICIAN', 'MANAGER'].includes(a.roleCode); }
export function requireReport(a: Actor, write = false) { if (!(write ? ['ADMIN', 'MANAGER'] : ['ADMIN', 'MANAGER', 'SUPERVISOR']).includes(a.roleCode))
    throw new ForbiddenException(); }
function workbook(...args: Parameters<typeof reportWorkbook>) { try {
    return reportWorkbook(...args);
}
catch (e) {
    if (e instanceof Error && e.message === 'EXPORT_CELL_TOO_LONG')
        throw new BadRequestException('Obsah jedné buňky přesahuje limit Excelu. Použijte podrobný export.');
    throw e;
} }
const stamp = <T extends {
    createdAt: Date;
}>(r: T) => ({ ...r, createdAt: r.createdAt.toISOString() });
const exportView = (r: {
    id: string;
    filename: string;
    sha256: string;
    createdAt: Date;
}) => ({ id: r.id, filename: r.filename, sha256: r.sha256, createdAt: r.createdAt.toISOString() });
@Injectable()
export class ReportingService {
    constructor(private readonly db: Database, private readonly clock: Clock) { }
    notices(identity: Identity, input: unknown) { const q = parse(noticeQuery, input); return domainTransaction(this.db, identity, false, async (tx, a) => { await accessiblePlant(tx, a, q.plantId); const manage = mayManageNotice(a); if (q.archive === 'true' && !manage)
        throw new ForbiddenException(); const at = this.clock.now(), page=q.archive==='true'?(q.page??1):1, pageSize=q.archive==='true'?50:200; const rows = await tx.notice.findMany({ where: { plantId: q.plantId, ...(q.archive === 'true' ? {} : { state: 'PUBLISHED', validFrom: { lte: at }, OR: [{ validUntil: null }, { validUntil: { gt: at } }] }) }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip:(page-1)*pageSize,take: pageSize+1 }); if (q.archive!=='true'&&rows.length > 200)
        throw new BadRequestException('Příliš mnoho sdělení. Archivujte starší položky.'); const users = await tx.user.findMany({ where: { id: { in: rows.map(r => r.updatedBy) } }, select: { id: true, displayName: true } }); return { canManage: manage, page,hasMore:rows.length>pageSize, items: rows.slice(0,pageSize).map(r => ({ ...stamp(r), validFrom: r.validFrom.toISOString(), validUntil: r.validUntil?.toISOString() ?? null, updatedAt: r.updatedAt.toISOString(), authorName: users.find(u => u.id === r.updatedBy)?.displayName || '—' })) }; }); }
    saveNotice(identity: Identity, input: unknown, raw?: string) { const dto = raw ? parse(noticeUpdate, input) : parse(noticeInput, input), id = raw ? parse(z.uuid(), raw) : randomUUID(); return domainTransaction(this.db, identity, true, async (tx, a) => { if (!mayManageNotice(a))
        throw new ForbiddenException(); await accessiblePlant(tx, a, dto.plantId); const old = raw ? await tx.notice.findUnique({ where: { id } }) : null; if (raw && (!old || old.plantId !== dto.plantId))
        throw new NotFoundException(); if (old && (old.state === 'ARCHIVED' || !('expectedVersion' in dto) || old.version !== dto.expectedVersion))
        throw new ConflictException('Sdělení se změnilo nebo již bylo archivováno.'); if (dto.deviceId && !await tx.device.findFirst({ where: { id: dto.deviceId, plantId: dto.plantId, active: true } }))
        throw new NotFoundException(); const fields = { plantId: dto.plantId, deviceId: dto.deviceId, title: dto.title, text: dto.text, priority: dto.priority, state: dto.state, validFrom: new Date(dto.validFrom), validUntil: dto.validUntil ? new Date(dto.validUntil) : null, updatedBy: a.id, updatedAt: this.clock.now() }; if (old)
        await tx.notice.update({ where: { id, version: old.version }, data: { ...fields, version: { increment: 1 } } });
    else
        await tx.notice.create({ data: { ...fields, id, createdBy: a.id } }); await audit(tx, a, old ? 'NOTICE_UPDATED' : 'NOTICE_CREATED', id, old, fields, dto.plantId); return { id }; }); }
    report(identity: Identity, input: unknown) { const q = parse(reportingQuery, input); return domainTransaction(this.db, identity, false, async (tx, a) => { requireReport(a); const p = await accessiblePlant(tx, a, q.plantId); return (await reportingData(tx, q, p)).summary; }, 30000); }
    createExport(identity: Identity, input: unknown) { const dto = parse(exportInput, input); return domainTransaction(this.db, identity, true, async (tx, a) => { requireReport(a, true); const p = await accessiblePlant(tx, a, dto.query.plantId); const hash = createHash('sha256').update(JSON.stringify(dto)).digest('hex'), old = await tx.exportArtifact.findUnique({ where: { id: dto.id } }); if (old) {
        if (old.actorId !== a.id || old.plantId !== p.id || old.requestHash !== hash)
            throw new ConflictException();
        return exportView(old);
    } const d = await reportingData(tx, dto.query, p), createdAt = this.clock.now().toISOString(), data = workbook({ plantName: p.name, timeZone: p.timeZone, from: dto.query.from, to: dto.query.to, mode: dto.mode, createdAt, filters: JSON.stringify({deviceId:dto.query.deviceId,taskGroupId:dto.query.taskGroupId,outcome:dto.query.outcome}) }, d.rows, d.services); if (data.length > 4 * 1024 * 1024)
        throw new BadRequestException('Export je příliš velký. Zkraťte období.'); const sha256 = createHash('sha256').update(data).digest('hex'), filename = `BPS-${dto.mode}-${dto.query.from}-${dto.query.to}-${dto.id}.xlsx`; const row = await tx.exportArtifact.create({ data: { id: dto.id, plantId: p.id, actorId: a.id, mode: dto.mode, fromDate: date(dto.query.from), toDate: date(dto.query.to), filename, data, sha256, requestHash: hash } }); await audit(tx, a, 'EXPORT_CREATED', row.id, null, { mode: row.mode, from: dto.query.from, to: dto.query.to, sha256 }, p.id); return exportView(row); }, 30000); }
    exports(identity: Identity, input: unknown) { const q = parse(z.object({ plantId: z.uuid() }).strict(), input); return domainTransaction(this.db, identity, false, async (tx, a) => { requireReport(a, true); await accessiblePlant(tx, a, q.plantId); return (await tx.exportArtifact.findMany({ where: { plantId: q.plantId }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, filename: true, sha256: true, createdAt: true, mode: true } })).map(r => ({ ...exportView(r), mode: r.mode })); }); }
    download(identity: Identity, raw: string) { const id = parse(z.uuid(), raw); return domainTransaction(this.db, identity, true, async (tx, a) => { requireReport(a, true); const r = await tx.exportArtifact.findUnique({ where: { id } }); if (!r)
        throw new NotFoundException(); await accessiblePlant(tx, a, r.plantId); await audit(tx, a, 'EXPORT_DOWNLOADED', id, null, { sha256: r.sha256 }, r.plantId); return { filename: r.filename, sha256: r.sha256, base64: Buffer.from(r.data).toString('base64') }; }); }
    send(identity: Identity, raw: string) { const id = parse(z.uuid(), raw); return domainTransaction(this.db, identity, true, async (tx, a) => { requireReport(a, true); const r = await tx.exportArtifact.findUnique({ where: { id } }); if (!r)
        throw new NotFoundException(); await accessiblePlant(tx, a, r.plantId); const c = sharePointConfig(process.env), target = c.targets[r.plantId]; if (!target)
        throw new BadRequestException('Pro tuto BPS není nastaven SharePoint.'); if (identity.tenantId.toLowerCase() !== c.tenantId.toLowerCase())
        throw new ForbiddenException(); const old = await tx.sharePointDelivery.findUnique({ where: { exportId: id } }); if (old)
        return { id: old.id }; const deliveryId = randomUUID(); await tx.sharePointDelivery.create({ data: { id: deliveryId, exportId: id, plantId: r.plantId, actorId: a.id, driveId: target.driveId, folderId: target.folderId } }); await audit(tx, a, 'SHAREPOINT_QUEUED', deliveryId, null, { exportId: id }, r.plantId); return { id: deliveryId }; }); }
    deliveries(identity: Identity, input: unknown) { const q = parse(z.object({ plantId: z.uuid() }).strict(), input); return domainTransaction(this.db, identity, false, async (tx, a) => { requireReport(a, true); await accessiblePlant(tx, a, q.plantId); let configured = false; try {
        configured = !!sharePointConfig(process.env).targets[q.plantId];
    }
    catch { /* UI exposes capability, never secrets. */ } const items = await tx.sharePointDelivery.findMany({ where: { plantId: q.plantId }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, exportId: true, state: true, attempts: true, lastError: true, webUrl: true, createdAt: true } }); return { configured, items: items.map(stamp) }; }); }
}
@Controller()
export class ReportingController {
    constructor(private readonly service: ReportingService) { }
    @Get('notices')
    notices(
    @Req()
    r: AuthRequest, 
    @Query()
    q: unknown) { return this.service.notices(r.identity, q); }
    @Post('notices')
    notice(
    @Req()
    r: AuthRequest, 
    @Body()
    b: unknown) { return this.service.saveNotice(r.identity, b); }
    @Patch('notices/:id')
    update(
    @Req()
    r: AuthRequest, 
    @Param('id')
    id: string, 
    @Body()
    b: unknown) { return this.service.saveNotice(r.identity, b, id); }
    @Get('reporting')
    report(
    @Req()
    r: AuthRequest, 
    @Query()
    q: unknown) { return this.service.report(r.identity, q); }
    @Post('exports')
    createExport(
    @Req()
    r: AuthRequest, 
    @Body()
    b: unknown) { return this.service.createExport(r.identity, b); }
    @Get('exports')
    exports(
    @Req()
    r: AuthRequest, 
    @Query()
    q: unknown) { return this.service.exports(r.identity, q); }
    @Get('exports/:id/download')
    download(
    @Req()
    r: AuthRequest, 
    @Param('id')
    id: string) { return this.service.download(r.identity, id); }
    @Post('exports/:id/sharepoint')
    send(
    @Req()
    r: AuthRequest, 
    @Param('id')
    id: string, 
    @Body()
    body: unknown) { parse(z.object({}).strict(), body); return this.service.send(r.identity, id); }
    @Get('sharepoint-deliveries')
    deliveries(
    @Req()
    r: AuthRequest, 
    @Query()
    q: unknown) { return this.service.deliveries(r.identity, q); }
}
