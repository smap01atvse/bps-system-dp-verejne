import { parseConfig } from "../config";
import { Database } from "../database";
import { verifyRuntimeIdentity } from "../runtime-identity";
import { dispatchNotifications, graphTransport } from "./notifications";
async function main() {
  let stage = "APPLICATION_CONFIG";
  try {
    const config = parseConfig(process.env);
    stage = "MAIL_CONFIG";
    const send = graphTransport(process.env), db = new Database();
    try {
      stage = "DATABASE_IDENTITY";
      // Same production guard as API startup. Local development may use its local SA.
      if (config.NODE_ENV === "production") await verifyRuntimeIdentity(db);
      stage = "DISPATCH";
      const result = await dispatchNotifications(db, send);
      console.log(JSON.stringify({event:"notification_dispatch",...result}));
      if(result.failed) process.exitCode = 1;
    } finally { await db.$disconnect(); }
  } catch (error) {
    const configCode = error instanceof Error && /^MAIL_CONFIG_INVALID:[A-Z_,]+$/.test(error.message)
      ? error.message : "NOTIFICATION_WORKER_FAILED";
    console.error(JSON.stringify({event:"notification_worker_failed",stage,code:configCode}));
    process.exitCode = 1;
  }
}
void main();
