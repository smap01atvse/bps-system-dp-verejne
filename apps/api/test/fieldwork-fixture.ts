import { Database } from "../src/database";
import { Clock } from "../src/clock";
import { ExecutionsService } from "../src/executions/executions";
import { FieldworkService } from "../src/fieldwork/fieldwork";
/** Existing workflow regressions need verified devices after I2. Never imported by production. */
export function autoVerifiedExecutions(db: Database, clock: Clock) {
  const executions = new ExecutionsService(db, clock),
    field = new FieldworkService(db, clock),
    start = executions.start.bind(executions);
  executions.start = async (...args: Parameters<typeof start>) => {
    const e = await start(...args);
    for (const deviceId of new Set(e.items.map((i) => i.deviceId))) {
      const d = await db.device.findUniqueOrThrow({ where: { id: deviceId } });
      await field.verifications(args[0], e.id, {
        deviceId,
        code: d.qrCode ?? d.qrIdentifier,
      });
    }
    return e;
  };
  return executions;
}
