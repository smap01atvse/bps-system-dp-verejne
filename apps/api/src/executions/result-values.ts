import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { PlanItem, documented } from "./planning";

/** Exact decimal(18,6); never round an operator's measurement. */
export function numericValue(raw: string, scale: number) {
  if (
    !/^-?(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/.test(raw) ||
    (raw.split(".")[1]?.length ?? 0) > scale
  )
    throw new BadRequestException("Invalid measurement precision");
  const [whole, part = ""] = raw.split(".");
  const fraction = part.replace(/0+$/, "");
  return (
    (whole === "-0" && !fraction ? "0" : whole) +
    (fraction ? "." + fraction : "")
  );
}
export function assertMutable(
  e: {
    performerId: string;
    state: string;
    version: number;
    businessDate: Date;
  },
  actorId: string,
  version: number,
  today: string,
  state: "DRAFT" | "READY",
) {
  if (e.performerId !== actorId) throw new ForbiddenException();
  if (e.version !== version || e.state !== state)
    throw new ConflictException("Conflict; reload the execution");
  if (e.businessDate.toISOString().slice(0, 10) !== today)
    throw new ConflictException("DAY_CLOSED");
}
export function assertComplete(items: PlanItem[]) {
  if (
    !items.some(documented) ||
    items.some(
      (i) =>
        (i.required ||
          (i.result?.outcome !== null && i.result?.outcome !== undefined)) &&
        !documented(i),
    )
  )
    throw new ConflictException(
      "Complete all required results and validate filled results",
    );
}
export function submissionHash(
  plantId: string,
  date: string,
  executions: { id: string; expectedVersion: number }[],
) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        plantId: plantId.toLowerCase(),
        date,
        executions: executions
          .map((e) => ({
            id: e.id.toLowerCase(),
            expectedVersion: e.expectedVersion,
          }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      }),
    )
    .digest("hex");
}
