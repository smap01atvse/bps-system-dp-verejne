import {ConflictException} from "@nestjs/common";
import {Actor} from "../policy";
export function assertReview(
  previous: { revision: number; state: string } | undefined,
  expected: number,
  next: string,
) {
  if (
    (previous?.revision ?? 0) !== expected ||
    previous?.state === "ARCHIVED" ||
    (next === "ARCHIVED" && !previous)
  )
    throw new ConflictException("Report review changed or cannot be archived");
}

export function canReviewReport(a: Actor) { return a.roleCode !== "OPERATOR"; }
export function canRepairCase(a: Actor, severity: string) { return a.roleCode !== "OPERATOR" || severity === "MINOR"; }
