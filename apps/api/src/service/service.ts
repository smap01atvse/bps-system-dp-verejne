import {Body,Controller,Get,Post,Param,Query,Req,Injectable,ForbiddenException} from '@nestjs/common';
import {z} from 'zod';
import {Database} from '../database';
import {Clock} from '../clock';
import {AuthRequest,Identity} from '../auth';
import {accessiblePlant,domainTransaction,parse} from '../domain-context';
import {reviewReport,serviceCases,submitInspection,inspectionHistory} from './report-service';
const dates=<T extends {createdAt:Date}>(v:T)=>({...v,createdAt:v.createdAt.toISOString()});
@Injectable()
export class ServiceWorkflow {
 constructor(private readonly db:Database,private readonly clock:Clock){}
  reviews(identity: Identity, raw: string, input?: unknown) { return reviewReport(this.db,this.clock,identity,raw,input); }
  cases(identity:Identity,input:unknown){return serviceCases(this.db,this.clock,identity,input);}
  submitInspection(identity:Identity,input:unknown){return submitInspection(this.db,this.clock,identity,input);}
  inspectionHistory(identity:Identity,input:unknown){return inspectionHistory(this.db,this.clock,identity,input);}
  notifications(identity: Identity, raw: string) {
    const id = parse(z.uuid(), raw);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      if (!["ADMIN","SUPERVISOR"].includes(a.roleCode)) throw new ForbiddenException();
      await accessiblePlant(tx, a, id);
      const rows = await tx.notificationDelivery.findMany({
        where: { plantId: id },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          eventId: true,
          kind: true,
          state: true,
          attempts: true,
          lastError: true,
          createdAt: true,
        },
      });
      return rows.map(dates);
    });
  }
}
@Controller()
export class ServiceController {
  constructor(private readonly service: ServiceWorkflow) {}
  @Get("service-cases") cases(@Req() r:AuthRequest,@Query() q:unknown){return this.service.cases(r.identity,q);}
  @Post("service-inspections") submitInspection(@Req() r:AuthRequest,@Body() b:unknown){return this.service.submitInspection(r.identity,b);}
  @Get("service-inspections") inspectionHistory(@Req() r:AuthRequest,@Query() q:unknown){return this.service.inspectionHistory(r.identity,q);}
  @Get("inspections/:id/reviews") reviews(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.reviews(r.identity, id);
  }
  @Post("inspections/:id/reviews") review(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.reviews(r.identity, id, b);
  }
  @Get("plants/:id/notifications") notifications(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.notifications(r.identity, id);
  }
}
