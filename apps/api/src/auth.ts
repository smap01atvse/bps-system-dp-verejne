import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from "jose";
import { z } from "zod";
import { Database } from "./database";
export const entraConfigSchema = z.object({
  tenantId: z.uuid(),
  audience: z.uuid(),
  clientId: z.uuid(),
  scope: z.string().regex(/^[A-Za-z][A-Za-z0-9_.-]*$/),
});
export type EntraConfig = z.infer<typeof entraConfigSchema>;
export type Identity = { tenantId: string; objectId: string; email?: string };
export type AuthRequest = {
  headers: { authorization?: string };
  identity: Identity;
};
/** The key resolver is injectable for cryptographic unit tests, never via env/HTTP. */
export async function verifyAccessToken(
  token: string,
  config: EntraConfig,
  keys: JWTVerifyGetKey,
): Promise<Identity> {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: `https://login.microsoftonline.com/${config.tenantId}/v2.0`,
    audience: config.audience,
    requiredClaims: ["exp", "iat", "nbf", "tid", "oid", "azp", "scp", "ver"],
    clockTolerance: 5,
  });
  if (
    payload.ver !== "2.0" ||
    payload.tid !== config.tenantId ||
    payload.azp !== config.clientId ||
    payload.idtyp === "app" ||
    typeof payload.scp !== "string" ||
    !payload.scp.split(" ").includes(config.scope)
  )
    throw new Error("Invalid access token");
  const email = z.string().email().max(254).safeParse(payload.email);
  return {
    tenantId: config.tenantId,
    objectId: z.uuid().parse(payload.oid),
    ...(email.success ? { email: email.data } : {}),
  };
}
@Injectable()
export class TokenVerifier {
  private config?: EntraConfig;
  private keys?: JWTVerifyGetKey;
  constructor() {
    const env = process.env;
    if (
      env.ENTRA_TENANT_ID ||
      env.ENTRA_API_CLIENT_ID ||
      env.ENTRA_SPA_CLIENT_ID
    ) {
      this.config = entraConfigSchema.parse({
        tenantId: env.ENTRA_TENANT_ID,
        audience: env.ENTRA_API_CLIENT_ID,
        clientId: env.ENTRA_SPA_CLIENT_ID,
        scope: env.ENTRA_SCOPE,
      });
      this.keys = createRemoteJWKSet(
        new URL(
          `https://login.microsoftonline.com/${this.config.tenantId}/discovery/v2.0/keys`,
        ),
        { timeoutDuration: 5000 },
      );
    }
  }
  async verify(token: string): Promise<Identity> {
    if (!this.config || !this.keys) throw new Error("Entra not configured");
    return verifyAccessToken(token, this.config, this.keys);
  }
}
@Injectable()
export class EntraGuard implements CanActivate {
  constructor(
    private readonly verifier: TokenVerifier,
    private readonly db: Database,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Explicit public metadata is attached only to the two health handlers in app.ts.
    if (Reflect.getMetadata("bps.health", context.getHandler()) === true)
      return true;
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const header = request.headers.authorization;
    if (!header || !/^Bearer [^\s]+$/.test(header) || header.length > 16384)
      throw new UnauthorizedException();
    try {
      request.identity = await this.verifier.verify(header.slice(7));
    } catch {
      throw new UnauthorizedException();
    }
    const user = await this.db.user.findUnique({
      where: {
        tenantId_objectId: {
          tenantId: request.identity.tenantId,
          objectId: request.identity.objectId,
        },
      },
    });
    if (!user?.active) throw new ForbiddenException("Account not enabled");
    return true;
  }
}
