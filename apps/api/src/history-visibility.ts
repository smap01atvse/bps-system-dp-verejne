import { Prisma } from "@prisma/client";
import { Actor } from "./policy";
import { businessDate } from "./assignment-range";
import { dateValue } from "./tasks/calendar";
export async function historyVisibility(tx: Prisma.TransactionClient, actor: Actor, plantId: string,
  timeZone: string, now: Date): Promise<Prisma.DailyGroupExecutionWhereInput> {
  if (actor.roleCode !== "OPERATOR") return {};
  const today = dateValue(businessDate(now, timeZone));
  const assignments = await tx.taskGroupAssignment.findMany({where:{plantId, performerId:actor.id,
    validFromDate:{lte:today}, OR:[{validToDate:null},{validToDate:{gt:today}}]},select:{taskGroupId:true}});
  return {OR:[{performerId:actor.id},{taskGroupId:{in:assignments.map(a=>a.taskGroupId)}}]};
}
