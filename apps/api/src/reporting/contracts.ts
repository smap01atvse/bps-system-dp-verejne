import { z } from 'zod';
const id = z.uuid(), day = z.iso.date();
export const reportingQuery = z.object({ plantId: id, from: day, to: day, deviceId: id.optional(), taskGroupId: id.optional(), outcome: z.enum(['OK','MINOR','MAJOR','INFO']).optional() }).strict().refine(q => q.from <= q.to && (Date.parse(q.to) - Date.parse(q.from)) / 86400000 <= 365, 'Invalid period');
export const noticeQuery = z.object({ plantId: id, archive: z.enum(['true', 'false']).optional(), page:z.coerce.number().int().min(1).max(100000).optional() }).strict();
export const noticeInput = z.object({ plantId: id, deviceId: id.nullable(), title: z.string().trim().min(1).max(160), text: z.string().trim().min(1).max(4000), priority: z.enum(['INFO', 'WARNING', 'URGENT']), state: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']), validFrom: z.iso.datetime(), validUntil: z.iso.datetime().nullable() }).strict().refine(n => !n.validUntil || Date.parse(n.validUntil) > Date.parse(n.validFrom));
export const noticeUpdate = noticeInput.safeExtend({ expectedVersion: z.number().int().positive() });
const notice = z.object({ id, plantId: id, deviceId: id.nullable(), title: z.string(), text: z.string(), priority: z.enum(['INFO', 'WARNING', 'URGENT']), state: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']), validFrom: z.string(), validUntil: z.string().nullable(), createdBy: id, updatedBy: id, createdAt: z.string(), updatedAt: z.string(), version: z.number(), authorName: z.string() });
export const exportInput = z.object({ id, mode: z.enum(['MATRIX', 'DETAIL']), query: reportingQuery }).strict();
const exportView = z.object({ id, filename: z.string(), sha256: z.string(), createdAt: z.string() });
const delivery = z.object({ id, exportId: id, state: z.string(), attempts: z.number(), lastError: z.string().nullable(), webUrl: z.string().nullable(), createdAt: z.string() });
export const reportingContracts = [
    { operationId: 'listNotices', method: 'get', path: '/notices', query: noticeQuery, response: z.object({ canManage: z.boolean(), page:z.number(),hasMore:z.boolean(), items: z.array(notice) }) },
    { operationId: 'createNotice', method: 'post', path: '/notices', body: noticeInput, response: z.object({ id }) },
    { operationId: 'updateNotice', method: 'patch', path: '/notices/{id}', body: noticeUpdate, response: z.object({ id }) },
    { operationId: 'getReporting', method: 'get', path: '/reporting', query: reportingQuery, response: z.object({ plantName: z.string(), timeZone: z.string(), from: z.string(), to: z.string(), reports: z.number(), pendingReviews: z.number(), documented: z.number(), outcomes: z.object({ OK: z.number(), MINOR: z.number(), MAJOR: z.number(), INFO: z.number() }), openServiceNow: z.number(), repairedInPeriod: z.number(), daily: z.array(z.object({ date: z.string(), total: z.number(), faults: z.number() })) }) },
    { operationId: 'createExport', method: 'post', path: '/exports', body: exportInput, response: exportView },
    { operationId: 'listExports', method: 'get', path: '/exports', query: z.object({ plantId: id }).strict(), response: z.array(exportView.extend({ mode: z.string() })) },
    { operationId: 'downloadExport', method: 'get', path: '/exports/{id}/download', response: z.object({ filename: z.string(), base64: z.string(), sha256: z.string() }) },
    { operationId: 'sendExportToSharePoint', method: 'post', path: '/exports/{id}/sharepoint', body: z.object({}).strict(), response: z.object({ id }) },
    { operationId: 'listSharePointDeliveries', method: 'get', path: '/sharepoint-deliveries', query: z.object({ plantId: id }).strict(), response: z.object({ configured: z.boolean(), items: z.array(delivery) }) },
] as const;
