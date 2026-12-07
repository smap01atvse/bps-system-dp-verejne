import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const env = process.env;
if (
  !guid.test(env.VITE_ENTRA_TENANT_ID ?? "") ||
  !guid.test(env.VITE_ENTRA_SPA_CLIENT_ID ?? "") ||
  !/^api:\/\/[0-9a-f-]{36}\/[A-Za-z][A-Za-z0-9_.-]*$/i.test(
    env.VITE_ENTRA_API_SCOPE ?? "",
  )
)
  throw Error("Release requires the actual public Entra SPA configuration");
if (env.ENTRA_TENANT_ID && env.ENTRA_TENANT_ID !== env.VITE_ENTRA_TENANT_ID)
  throw Error("Tenant configuration mismatch");
if (
  env.ENTRA_SPA_CLIENT_ID &&
  env.ENTRA_SPA_CLIENT_ID !== env.VITE_ENTRA_SPA_CLIENT_ID
)
  throw Error("SPA configuration mismatch");
if (
  env.ENTRA_API_CLIENT_ID &&
  env.VITE_ENTRA_API_SCOPE !==
    `api://${env.ENTRA_API_CLIENT_ID}/${env.ENTRA_SCOPE}`
)
  throw Error("API scope mismatch");
const state = spawnSync("git", ["status", "--porcelain"], { encoding: "utf8" });
if (state.status !== 0 || state.stdout.trim())
  throw Error("Release requires a clean committed checkout");
for (const args of [
  ["run", "db:generate"],
  ["run", "api:generate"],
  ["run", "typecheck"],
  ["run", "lint"],
  ["test"],
  ["run", "build"],
]) {
  const r = spawnSync("npm", args, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
const hash = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const migrations = readdirSync("prisma/migrations", { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => ({
    name: e.name,
    sha256: hash(`prisma/migrations/${e.name}/migration.sql`),
  }));
const commit = spawnSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).stdout.trim();
mkdirSync("release", { recursive: true });
writeFileSync(
  "release/manifest.json",
  JSON.stringify(
    {
      commit,
      preparedAt: new Date().toISOString(),
      migrations,
      lockfileSha256: hash("package-lock.json"),
      apiEntrySha256: hash("apps/api/dist/src/main.js"),
      webEntrySha256: hash("apps/web/dist/index.html"),
      sqlIntegration: "must be attached separately",
      entra: "not asserted",
      restore: "not asserted",
      uat: "pending",
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "Release files built; this is preparation, not deployment or acceptance.",
);
