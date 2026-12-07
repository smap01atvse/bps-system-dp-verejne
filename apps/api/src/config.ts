import { z } from "zod";
// Remove braced values before inspecting connection options, so a password cannot
// masquerade as a TLS option. Reject duplicates rather than relying on driver order.
function option(url: string, key: string): string | undefined {
  const visible = url.replace(/\{(?:[^}]|}})*\}/g, "{}");
  const values = [
    ...visible.matchAll(new RegExp(`;${key}=([^;]*)(?=;|$)`, "gi")),
  ];
  return values.length === 1 ? values[0]?.[1]?.toLowerCase() : undefined;
}
const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]),
    API_BIND: z.enum(["127.0.0.1", "0.0.0.0"]).default("127.0.0.1"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z
      .string()
      .startsWith("sqlserver://")
      .refine((v) => option(v, "encrypt") === "true", "Explicit TLS required"),
  })
  .superRefine((c, ctx) => {
    if (
      c.NODE_ENV === "production" &&
      option(c.DATABASE_URL, "trustServerCertificate") !== "false"
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Production requires certificate verification",
      });
    }
  });
export type Config = z.infer<typeof schema>;
export function parseConfig(env: NodeJS.ProcessEnv): Config {
  if (
    env.NODE_ENV === "production" &&
    !z
      .object({
        ENTRA_TENANT_ID: z.uuid(),
        ENTRA_API_CLIENT_ID: z.uuid(),
        ENTRA_SPA_CLIENT_ID: z.uuid(),
        ENTRA_SCOPE: z.string().regex(/^[A-Za-z][A-Za-z0-9_.-]*$/),
      })
      .safeParse(env).success
  )
    throw new Error("Production Entra configuration is required");
  const result = schema.safeParse(env);
  if (!result.success)
    throw new Error(
      "Invalid configuration: NODE_ENV, PORT or SQL Server TLS settings",
    );
  return result.data;
}
