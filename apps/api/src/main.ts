import { verifyRuntimeIdentity } from "./runtime-identity";
import { Database } from "./database";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app";
import { parseConfig } from "./config";
import { configureHttp } from "./http";
async function main(): Promise<void> {
  const config = parseConfig(process.env);
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  try {
    configureHttp(app);
    if (config.NODE_ENV === "production")
      await verifyRuntimeIdentity(app.get(Database));
    const server = await app.listen(config.PORT, config.API_BIND);
    server.requestTimeout = 15000;
    server.headersTimeout = 10000;
    server.keepAliveTimeout = 5000;
  } catch (error) {
    await app.close();
    throw error;
  }
}
void main().catch(() => {
  console.error(
    "API startup failed; check configuration and service availability.",
  );
  process.exitCode = 1;
});
