import { z } from 'zod';
import { createHash, randomUUID } from 'node:crypto';
import { Database } from '../database';
import { serializable } from '../transaction';
const target = z.object({ driveId: z.string().regex(/^[A-Za-z0-9!_,.-]{1,200}$/), folderId: z.string().regex(/^[A-Za-z0-9!_,.-]{1,200}$/) }).strict();
export function sharePointConfig(env: NodeJS.ProcessEnv) { try {
    const c = z.object({ SP_TENANT_ID: z.uuid(), SP_CLIENT_ID: z.uuid(), SP_CLIENT_SECRET: z.string().min(1), SP_TARGETS_JSON: z.string() }).parse(env);
    const targets = z.record(z.uuid(), target).parse(JSON.parse(c.SP_TARGETS_JSON));
    return { tenantId: c.SP_TENANT_ID, clientId: c.SP_CLIENT_ID, secret: c.SP_CLIENT_SECRET, targets };
}
catch {
    throw new Error('SHAREPOINT_CONFIG_INVALID');
} }
const safe = (e: unknown) => e instanceof Error && /^SP_(AUTH_HTTP_\d{3}|GRAPH_HTTP_\d{3}|UPLOAD_HTTP_\d{3}|REMOTE_CONFLICT|INVALID_RESPONSE|UNTRUSTED_UPLOAD_URL|SOURCE_HASH_MISMATCH)$/.test(e.message) ? e.message : 'SP_TRANSPORT_FAILED';
const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
export type Transfer = {
    driveId: string;
    folderId: string;
    filename: string;
    data: Uint8Array;
    sha256: string;
};
export type TransferResult = {
    remoteItemId: string;
    webUrl: string;
};
async function readBounded(response: Response, max = 4 * 1024 * 1024) { const reader = response.body?.getReader(); if (!reader)
    throw new Error('SP_INVALID_RESPONSE'); const chunks: Uint8Array[] = []; let size = 0; try {
    for (;;) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.length;
        if (size > max)
            throw new Error('SP_REMOTE_CONFLICT');
        chunks.push(value);
    }
}
finally {
    await reader.cancel();
} return Buffer.concat(chunks); }
export function graphSharePoint(env: NodeJS.ProcessEnv, request: typeof fetch = fetch) {
    const c = sharePointConfig(env);
    return async (job: Transfer): Promise<TransferResult> => {
        if (digest(job.data) !== job.sha256)
            throw new Error('SP_SOURCE_HASH_MISMATCH');
        const auth = await request(`https://login.microsoftonline.com/${c.tenantId}/oauth2/v2.0/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default' }), signal: AbortSignal.timeout(10000) });
        if (!auth.ok)
            throw new Error(`SP_AUTH_HTTP_${auth.status}`);
        const token = z.object({ access_token: z.string().min(1) }).parse(await auth.json()).access_token;
        const base = `https://graph.microsoft.com/v1.0/drives/${encodeURIComponent(job.driveId)}/items/${encodeURIComponent(job.folderId)}:/${encodeURIComponent(job.filename)}`;
        const headers = { Authorization: `Bearer ${token}` };
        const finish = (value: unknown) => { const r = z.object({ id: z.string().min(1), webUrl: z.url(), size: z.number() }).safeParse(value); if (!r.success || r.data.size !== job.data.byteLength)
            throw new Error('SP_INVALID_RESPONSE'); const url = new URL(r.data.webUrl); if (url.protocol !== 'https:' || !url.hostname.endsWith('.sharepoint.com'))
            throw new Error('SP_INVALID_RESPONSE'); return { remoteItemId: r.data.id, webUrl: r.data.webUrl }; };
        const existing = await request(base, { headers, signal: AbortSignal.timeout(10000) });
        if (existing.ok) {
            const value = await existing.json();
            const result = finish(value);
            const bytes = await request(base + ':/content', { headers, signal: AbortSignal.timeout(20000) });
            if (!bytes.ok)
                throw new Error(`SP_GRAPH_HTTP_${bytes.status}`);
            if (digest(await readBounded(bytes)) !== job.sha256)
                throw new Error('SP_REMOTE_CONFLICT');
            return result;
        }
        if (existing.status !== 404)
            throw new Error(`SP_GRAPH_HTTP_${existing.status}`);
        // Conflict=fail is explicit. A user-created or unrelated remote item is never replaced.
        const session = await request(base + ':/createUploadSession', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'fail', name: job.filename } }), signal: AbortSignal.timeout(10000) });
        if (!session.ok)
            throw new Error(`SP_GRAPH_HTTP_${session.status}`);
        const parsed = z.object({ uploadUrl: z.url() }).safeParse(await session.json());
        if (!parsed.success)
            throw new Error('SP_INVALID_RESPONSE');
        const u = new URL(parsed.data.uploadUrl);
        if (u.protocol !== 'https:' || !(u.hostname.endsWith('.sharepoint.com') || u.hostname.endsWith('.up.1drv.com')))
            throw new Error('SP_UNTRUSTED_UPLOAD_URL');
        const response = await request(u.toString(), { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(job.data.byteLength), 'Content-Range': `bytes 0-${job.data.byteLength - 1}/${job.data.byteLength}` }, body: Buffer.from(job.data), signal: AbortSignal.timeout(30000) });
        if (![200, 201].includes(response.status))
            throw new Error(`SP_UPLOAD_HTTP_${response.status}`);
        return finish(await response.json());
    };
}
export async function dispatchSharePoint(db: Database, env: NodeJS.ProcessEnv, send: (job: Transfer) => Promise<TransferResult>, now = () => new Date()) {
    const config = sharePointConfig(env);
    let processed = 0, delivered = 0, failed = 0, suppressed = 0;
    const failureCodes: Record<string, number> = {};
    for (let n = 0; n < 10; n++) {
        const claimed = await serializable(db, async (tx) => {
            await tx.$queryRaw `SELECT id FROM dbo.Bootstrap WITH(UPDLOCK,HOLDLOCK) WHERE id=1`;
            await tx.sharePointDelivery.updateMany({ where: { state: 'PROCESSING', attempts: 5, leaseUntil: { lt: now() } }, data: { state: 'FAILED', lastError: 'SP_LAST_ATTEMPT_UNCERTAIN', leaseToken: null, leaseUntil: null } });
            const row = await tx.sharePointDelivery.findFirst({ where: { attempts: { lt: 5 }, OR: [{ state: { in: ['PENDING', 'FAILED'] }, nextAttemptAt: { lte: now() } }, { state: 'PROCESSING', leaseUntil: { lt: now() } }] }, orderBy: { createdAt: 'asc' } });
            if (!row)
                return null;
            const user = await tx.user.findUnique({ where: { id: row.actorId }, include: { userPlants: { where: { plantId: row.plantId, active: true, plant: { active: true } } } } }), plant = await tx.plant.findUnique({ where: { id: row.plantId } }), dest = config.targets[row.plantId];
            if (!user?.active || !['ADMIN', 'MANAGER'].includes(user.roleCode) || !plant?.active || (user.roleCode !== 'ADMIN' && !user.userPlants.length) || user.tenantId.toLowerCase() !== config.tenantId.toLowerCase() || !dest || dest.driveId !== row.driveId || dest.folderId !== row.folderId) {
                await tx.sharePointDelivery.update({ where: { id: row.id }, data: { state: 'SUPPRESSED', lastError: 'SP_ACCESS_OR_TARGET_CHANGED', leaseToken: null, leaseUntil: null } });
                return { suppressed: true as const };
            }
            const source = await tx.exportArtifact.findUniqueOrThrow({ where: { id: row.exportId } });
            if (source.plantId !== row.plantId)
                throw new Error('SP_SOURCE_SCOPE_MISMATCH');
            const token = randomUUID(), attempts = row.attempts;
            await tx.sharePointDelivery.update({ where: { id: row.id }, data: { state: 'PROCESSING', attempts: { increment: 1 }, leaseToken: token, leaseUntil: new Date(now().getTime() + 120000) } });
            return { suppressed: false as const, row: { ...row, attempts }, source, token };
        });
        if (!claimed)
            break;
        processed++;
        if (claimed.suppressed) {
            suppressed++;
            continue;
        }
        let state = 'DELIVERED', error: string | null = null, result: TransferResult | undefined;
        try {
            result = await send({ driveId: claimed.row.driveId, folderId: claimed.row.folderId, filename: claimed.source.filename, data: claimed.source.data, sha256: claimed.source.sha256 });
            delivered++;
        }
        catch (e) {
            state = 'FAILED';
            error = safe(e);
            failureCodes[error] = (failureCodes[error] ?? 0) + 1;
            failed++;
        }
        await serializable(db, async (tx) => { const changed = await tx.sharePointDelivery.updateMany({ where: { id: claimed.row.id, leaseToken: claimed.token, state: 'PROCESSING' }, data: { state, lastError: error, leaseToken: null, leaseUntil: null, ...result, nextAttemptAt: new Date(now().getTime() + Math.min(60, 2 ** claimed.row.attempts) * 60000) } }); if (changed.count)
            await tx.sharePointAttempt.create({ data: { id: claimed.token, deliveryId: claimed.row.id, attempt: claimed.row.attempts + 1, state, errorCode: error } }); });
    }
    return { processed, delivered, failed, suppressed, failureCodes };
}
