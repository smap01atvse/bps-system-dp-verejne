import { verifyRuntimeIdentity } from "../apps/api/dist/src/runtime-identity.js";
import { PrismaClient } from "@prisma/client";
import { parseConfig } from "../apps/api/dist/src/config.js";
const db = new PrismaClient();
try {
  if (process.env.NODE_ENV !== "production") throw Error();
  const config = parseConfig(process.env);
  if (config.API_BIND !== "127.0.0.1") throw Error();
  await verifyRuntimeIdentity(db);
  console.log(
    JSON.stringify({
      event: "production_preflight",
      status: "passed",
      scope: "configuration and runtime principal, not UAT",
    }),
  );
} catch {
  console.error(
    "Production preflight failed: check Entra, verified TLS, schema and restricted runtime identity.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
