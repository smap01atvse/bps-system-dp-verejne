import { requestContext } from "./request-context";
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  INestApplication,
} from "@nestjs/common";
import helmet from "helmet";
import { json, type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
const messages: Record<number, string> = {
  400: "Invalid request",
  401: "Authentication required",
  403: "Forbidden",
  404: "Not found",
  409: "Conflict; reload and retry",
  413: "Request body too large",
  415: "JSON content type required",
  429: "Too many requests",
  503: "Not ready",
};
/** Extract schema identifiers only, never argument values or source excerpts. */
export function prismaValidationDetails(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientValidationError)) return {};
  const source = error.message.split(String.fromCharCode(27))
    .map(part => part.replace(/^\[[0-9;]*m/, "")).join("");
  const unknown = source.match(/Unknown argument\s+[`'"]([A-Za-z_][A-Za-z0-9_]{0,63})[`'"]/);
  const invalid = source.match(/(?:Invalid value for argument|Argument)\s+[`'"]([A-Za-z_][A-Za-z0-9_]{0,63})[`'"]/);
  const operation = source.match(/\b(device|auditEvent)\.(findFirst|findUnique|findUniqueOrThrow|create|update)\s*\(/);
  const argument = (unknown ?? invalid)?.[1];
  const allowed = new Set(["qrCode", "qrIdentifier", "qrChangeReason", "reason", "requestId", "locationId", "plantId",
    "id", "version", "expectedVersion", "data", "where", "OR", "actor", "action", "entityId", "beforeJson", "afterJson", "active", "code", "name"]);
  return {
    validationKind: unknown ? "UNKNOWN_ARGUMENT" : /is missing/.test(source) ? "MISSING_ARGUMENT" : invalid ? "INVALID_ARGUMENT" : "OTHER",
    ...(argument && allowed.has(argument) ? { validationArgument: argument } : {}),
    ...(operation ? { validationOperation: `${operation[1]}.${operation[2]}` } : {}),
  };
}
@Catch()
class SafeErrors implements ExceptionFilter {
  constructor(private readonly log: (entry: unknown) => void) {}
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const parserStatus = (error as { status?: number })?.status;
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : parserStatus === 413
          ? 413
          : parserStatus === 400
            ? 400
            : parserStatus === 415
              ? 415
              : 500;
    // Log only typed error identifiers; never the message, SQL, body or stack.
    if (status >= 500) {
      const known = error instanceof Prisma.PrismaClientKnownRequestError;
      const unknown = error instanceof Prisma.PrismaClientUnknownRequestError;
      const validation = error instanceof Prisma.PrismaClientValidationError;
      const initialisation = error instanceof Prisma.PrismaClientInitializationError;
      const source = known || unknown || initialisation ? error.message : "";
      const number = source.match(/(?:number|code|error\s*(?:number|code))\s*[:=]\s*["']?(\d{1,6})/i)?.[1];
      this.log({ event: "exception", requestId: response.getHeader("X-Request-Id"), status,
        errorType: known ? "PrismaClientKnownRequestError" : unknown ? "PrismaClientUnknownRequestError"
          : validation ? "PrismaClientValidationError" : initialisation ? "PrismaClientInitializationError" : "InternalError",
        ...(known ? { prismaCode: error.code } : {}),
        ...(initialisation && error.errorCode ? { prismaCode: error.errorCode } : {}),
        ...(number ? { sqlErrorNumber: Number(number) } : {}),
        ...prismaValidationDetails(error),
      });
    }
    response.status(status).json({
      statusCode: status,
      message: messages[status] ?? "Internal server error",
      requestId: response.getHeader("X-Request-Id"),
    });
  }
}
export function configureHttp(
  app: INestApplication,
  log: (entry: unknown) => void = (entry) => console.log(JSON.stringify(entry)),
): void {
  app.setGlobalPrefix("api");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
    }),
  );
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.setHeader("X-Request-Id", randomUUID());
    res.setHeader("Cache-Control", "no-store");
    res.on("finish", () =>
      log({
        event: "http",
        requestId: res.getHeader("X-Request-Id"),
        method: req.method,
        route: req.route?.path ?? "/unmatched",
        status: res.statusCode,
        durationMs: Date.now() - start,
      }),
    );
    if (
      ["POST", "PUT", "PATCH"].includes(req.method) &&
      !req.is("application/json")
    )
      return res.status(415).json({ statusCode: 415, message: messages[415] });
    requestContext.run(
      { requestId: String(res.getHeader("X-Request-Id")) },
      next,
    );
  });
  app.use(json({ limit: "512kb", strict: true, inflate: false }));
  app.useGlobalFilters(new SafeErrors(log));
  app.enableShutdownHooks();
}
