import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { businessDate } from '../assignment-range';
import { assessment, reviewInput } from '../service/contracts';
import { reportingQuery } from './contracts';
import { ExportRow } from './workbook';
export const date = (s: string) => new Date(s + 'T00:00:00.000Z');
const limit = (n: number, max: number) => { if (n > max)
    throw new BadRequestException('Příliš mnoho záznamů. Zkraťte období nebo použijte filtr.'); };
export async function reportingData(tx: Prisma.TransactionClient, q: z.infer<typeof reportingQuery>, plant: {
    id: string;
    name: string;
    timeZone: string;
}) {
    const reports = await tx.inspection.findMany({ where: { plantId: q.plantId, businessDate: { gte: date(q.from), lte: date(q.to) } }, orderBy: [{ businessDate: 'asc' }, { id: 'asc' }], take: 1001 });
    limit(reports.length, 1000);
    const sources = await tx.taskOccurrence.findMany({ where: { plantId: q.plantId, ...(q.deviceId ? { deviceId: q.deviceId } : {}), ...(q.taskGroupId ? { taskGroupId: q.taskGroupId } : {}), dailyGroupExecution: { inspectionId: { in: reports.map(r => r.id) } }, scheduleDeferrals: { none: {} }, inspectionResult: { outcome: q.outcome ?? { not: null } } }, include: { taskVersion: true, inspectionResult: { include: { deviceReading: true } }, dailyGroupExecution: true }, orderBy: [{ businessDate: 'asc' }, { id: 'asc' }], take: 20001 });
    limit(sources.length, 20000);
    const reviews = await tx.reportReview.findMany({ where: { inspectionId: { in: reports.map(r => r.id) } }, orderBy: { revision: 'desc' } });
    const last = new Map<string, typeof reviews[number]>();
    for (const r of reviews)
        if (!last.has(r.inspectionId))
            last.set(r.inspectionId, r);
    const assessed = new Map<string, z.infer<typeof assessment>>();
    for (const r of last.values())
        for (const v of reviewInput.shape.assessments.parse(JSON.parse(r.assessmentsJson)))
            assessed.set(v.occurrenceId, v);
    const relevant = new Set(sources.map(o => o.dailyGroupExecution.inspectionId!));
    const rows: ExportRow[] = sources.map(o => { const r = o.inspectionResult!, report = reports.find(p => p.id === o.dailyGroupExecution.inspectionId)!, a = assessed.get(o.id); return { occurrenceId: o.id, taskId: o.taskId, date: o.businessDate.toISOString().slice(0, 10), group: o.dailyGroupExecution.groupName, device: o.deviceName, task: o.taskVersion.name, outcome: r.outcome!, value: r.deviceReading?.valueHours.toString() ?? r.numericValue?.toString() ?? '', unit: o.taskVersion.unit ?? '', comment: r.comment ?? '', performer: report.performerName, reportId: report.id, completedAt: (r.observedAt ?? r.receivedAt).toISOString(), assessment: a?.outcome ?? '', serviceMode: a?.serviceMode ?? '' }; });
    const faults = await tx.confirmedFault.findMany({ where: { plantId: q.plantId }, take: 20001 });
    limit(faults.length, 20000);
    const sourceById = new Map(sources.map(o => [o.id, o]));
    // Include source contexts outside the report period: a repair can occur later.
    for (let i = 0; i < faults.length; i += 500) {
        const more = await tx.taskOccurrence.findMany({ where: { plantId: q.plantId, id: { in: faults.slice(i, i + 500).map(f => f.occurrenceId) } }, include: { taskVersion: true, inspectionResult: { include: { deviceReading: true } }, dailyGroupExecution: true } });
        for (const o of more)
            sourceById.set(o.id, o);
    }
    const selected = (f: typeof faults[number]) => { const o = sourceById.get(f.occurrenceId); return !!o && (!q.deviceId || o.deviceId === q.deviceId) && (!q.taskGroupId || o.taskGroupId === q.taskGroupId) && (!q.outcome || o.inspectionResult?.outcome === q.outcome); };
    const service = await tx.serviceInspection.findMany({ where: { plantId: q.plantId, createdAt: { gte: new Date(date(q.from).getTime() - 86400000), lt: new Date(date(q.to).getTime() + 2 * 86400000) } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: 1001 });
    limit(service.length, 1000);
    const inPeriod = service.filter(s => { const day = businessDate(s.createdAt, plant.timeZone); return day >= q.from && day <= q.to; });
    const items = await tx.serviceInspectionItem.findMany({ where: { serviceInspectionId: { in: inPeriod.map(s => s.id) } }, take: 20001 });
    limit(items.length, 20000);
    const repairs = new Set<string>(), services: (string | number | null)[][] = [];
    for (const i of items) {
        const f = faults.find(f => f.id === i.faultId);
        if (!f || !selected(f))
            continue;
        const s = inPeriod.find(s => s.id === i.serviceInspectionId)!, o = sourceById.get(f.occurrenceId)!;
        if (i.repaired)
            repairs.add(f.id);
        services.push([s.id, f.id, s.createdAt.toISOString(), s.actorName, o.deviceName, o.taskVersion.name, i.serviceMode, i.repaired ? 'Ano' : 'Ne', i.note]);
    }
    const outcomes = { OK: 0, MINOR: 0, MAJOR: 0, INFO: 0 }, daily = new Map<string, {
        date: string;
        total: number;
        faults: number;
    }>();
    for (const row of rows) {
        if (row.outcome in outcomes)
            outcomes[row.outcome as keyof typeof outcomes]++;
        const d = daily.get(row.date) ?? { date: row.date, total: 0, faults: 0 };
        d.total++;
        if (['MINOR', 'MAJOR'].includes(row.outcome))
            d.faults++;
        daily.set(row.date, d);
    }
    const selectedReports = q.deviceId || q.taskGroupId || q.outcome ? reports.filter(r => relevant.has(r.id)) : reports;
    return { rows, services, summary: { plantName: plant.name, timeZone: plant.timeZone, from: q.from, to: q.to, reports: selectedReports.length, pendingReviews: selectedReports.filter(r => !last.has(r.id)).length, documented: rows.length, outcomes, openServiceNow: faults.filter(f => f.state === 'OPEN' && selected(f)).length, repairedInPeriod: repairs.size, daily: [...daily.values()] } };
}
