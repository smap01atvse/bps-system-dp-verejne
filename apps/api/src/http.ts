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
@Catch()
class SafeErrors implements ExceptionFilter {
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
    // Never send/log a Prisma query, SQL URL, token, request body or stack.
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
  app.useGlobalFilters(new SafeErrors());
  app.enableShutdownHooks();
}
