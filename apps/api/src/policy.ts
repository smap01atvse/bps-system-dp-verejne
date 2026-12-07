import { ForbiddenException } from "@nestjs/common";
export type Actor = { id: string; roleCode: string; plantIds: string[] };
export function mayManageUser(
  actor: Actor,
  target: { id: string; roleCode: string; plantIds: string[] },
  nextRole: string,
): void {
  if (actor.roleCode === "ADMIN") return;
  const ordinary = ["OPERATOR", "SUPERVISOR", "TECHNICIAN"];
  if (
    actor.roleCode !== "MANAGER" ||
    actor.id === target.id ||
    !ordinary.includes(target.roleCode) ||
    !ordinary.includes(nextRole) ||
    target.plantIds.length === 0 ||
    target.plantIds.some((id) => !actor.plantIds.includes(id))
  )
    throw new ForbiddenException();
}
export function requireAdmin(actor: Actor): void {
  if (actor.roleCode !== "ADMIN") throw new ForbiddenException();
}
export function requireManager(actor: Actor): void {
  if (!["ADMIN", "MANAGER"].includes(actor.roleCode))
    throw new ForbiddenException();
}
