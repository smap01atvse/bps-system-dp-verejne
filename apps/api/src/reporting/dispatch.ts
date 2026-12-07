import { Database } from '../database';
import { parseConfig } from '../config';
import { verifyRuntimeIdentity } from '../runtime-identity';
import { dispatchSharePoint, graphSharePoint } from './sharepoint';
async function main() { let stage = 'APPLICATION_CONFIG'; try {
    const c = parseConfig(process.env);
    stage = 'SHAREPOINT_CONFIG';
    const send = graphSharePoint(process.env), db = new Database();
    try {
        stage = 'DATABASE_IDENTITY';
        if (c.NODE_ENV === 'production')
            await verifyRuntimeIdentity(db);
        stage = 'DISPATCH';
        const result = await dispatchSharePoint(db, process.env, send);
        console.log(JSON.stringify({ event: 'sharepoint_dispatch', ...result }));
        if (result.failed)
            process.exitCode = 1;
    }
    finally {
        await db.$disconnect();
    }
}
catch (e) {
    console.error(JSON.stringify({ event: 'sharepoint_worker_failed', stage, code: e instanceof Error && e.message === 'SHAREPOINT_CONFIG_INVALID' ? e.message : 'SHAREPOINT_WORKER_FAILED' }));
    process.exitCode = 1;
} }
void main();
