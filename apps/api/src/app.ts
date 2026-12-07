import {ReportingController,ReportingService} from "./reporting/service";
import { ServiceController, ServiceWorkflow } from "./service/service";
import { FieldworkController, FieldworkService } from "./fieldwork/fieldwork";
import { AuditController, AuditService } from "./audit/audit";
import {
  InspectionsController,
  InspectionsService,
} from "./inspections/inspections";
import {
  ExecutionWorkflowController,
  ExecutionWorkflow,
} from "./executions/workflow";
import { ReadingsController, ReadingsService } from "./readings/readings";
import "reflect-metadata";
import {
  ExecutionsController,
  ExecutionsService,
} from "./executions/executions";
import { Clock } from "./clock";
import { TasksController, TasksService } from "./tasks/tasks";
import {
  Controller,
  Get,
  Module,
  ServiceUnavailableException,
  SetMetadata,
} from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { Database } from "./database";
import { AdminService, AdminController } from "./admin";
import { CatalogController, CatalogService } from "./catalog";
import { EntraGuard, TokenVerifier } from "./auth";
@Controller("health")
export class HealthController {
  constructor(private readonly db: Database) {}
  @SetMetadata("bps.health", true) @Get("live") live(): { status: string } {
    return { status: "ok" };
  }
  @SetMetadata("bps.health", true) @Get("ready") async ready(): Promise<{
    status: string;
  }> {
    try {
      await this.db.$queryRaw`SELECT 1 AS ok`;
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException("Not ready");
    }
  }
}
@Module({
  controllers: [
    ReportingController,
    ServiceController,
    FieldworkController,
    AuditController,
    HealthController,
    ExecutionWorkflowController,
    InspectionsController,
    AdminController,
    CatalogController,
    TasksController,
    ExecutionsController,
    ReadingsController,
  ],
  providers: [
    ReportingService,
    ServiceWorkflow,
    FieldworkService,
    AuditService,
    ExecutionWorkflow,
    InspectionsService,
    Clock,
    Database,
    AdminService,
    CatalogService,
    TasksService,
    ExecutionsService,
    ReadingsService,
    TokenVerifier,
    { provide: APP_GUARD, useClass: EntraGuard },
  ],
})
export class AppModule {}
