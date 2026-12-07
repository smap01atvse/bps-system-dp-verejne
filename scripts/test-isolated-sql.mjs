import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { assertTestDatabase } from "./sql-url.mjs";
// This is the only documented reset entry. It never accepts a production-shaped URL.
if (process.env.BPS_INTEGRATION_CONFIRM !== "fresh-isolated-db")
  throw Error("Explicit fresh isolated SQL confirmation required");
assertTestDatabase(process.env.DATABASE_URL ?? "");
const db = new PrismaClient();
try {
  const [actual] = await db.$queryRaw`SELECT DB_NAME() name`;
  if (actual.name.toLowerCase() !== "bps_test") throw Error();
  await db.$disconnect();
  const cli = resolve("node_modules/prisma/build/index.js");
  for (const [binary, args] of [
    [process.execPath, [cli, "migrate", "reset", "--force", "--skip-seed"]],
    ["npm", ["run", "db:deploy"]],
    ["npm", ["run", "test:integration"]],
    ["npm", ["run", "test:upgrade"]],
  ]) {
    const r = spawnSync(binary, args, {
      stdio: "inherit",
      env: { ...process.env, NODE_ENV: "test" },
    });
    if (r.status !== 0) {
      process.exitCode = r.status ?? 1;
      break;
    }
  }
} catch {
  console.error(
    "Isolated SQL test stopped before reset: cannot confirm actual bps_test connection.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
