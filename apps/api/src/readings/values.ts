import { ConflictException, ForbiddenException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { Actor } from "../policy";
/** Integer tenths, never binary floating point. Validated decimal(12,1) input. */
export function hoursTenths(value: string): bigint {
  if (!/^(0|[1-9][0-9]{0,10})(\.[0-9])?$/.test(value))
    throw new Error("Invalid hours");
  const [whole, fraction = "0"] = value.split(".");
  return BigInt(whole!) * 10n + BigInt(fraction);
}
export function canonicalHours(value: string) {
  const n = hoursTenths(value);
  return `${n / 10n}.${n % 10n}`;
}
export function readingHash(
  mode: string,
  target: string,
  valueHours: string,
  allowDecrease: boolean,
  reason: string | null,
) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        mode,
        target,
        valueHours: canonicalHours(valueHours),
        allowDecrease,
        reason,
      }),
    )
    .digest("hex");
}
export function requireCorrectionRole(actor: Actor) {
  if (!["ADMIN", "SUPERVISOR"].includes(actor.roleCode))
    throw new ForbiddenException();
}
export function validateNeighbours(
  value: string,
  previous: { valueHours: string } | undefined,
  next: { valueHours: string; decreaseAllowed: boolean } | undefined,
  allowDecrease: boolean,
) {
  const v = hoursTenths(value);
  if (previous && v < hoursTenths(previous.valueHours) && !allowDecrease)
    throw new ConflictException(
      "Reading decreased; an authorized reasoned exception is required",
    );
  if (next && !next.decreaseAllowed && v > hoursTenths(next.valueHours))
    throw new ConflictException(
      "Correction would invalidate the following reading",
    );
}
export type ChainRow = { id: string; replacesReadingId: string | null };
export function readingChain<T extends ChainRow>(root: T, rows: T[]): T[] {
  const byPrevious = new Map<string, T>();
  for (const r of rows)
    if (r.replacesReadingId) {
      if (byPrevious.has(r.replacesReadingId))
        throw new ConflictException("Ambiguous correction chain");
      byPrevious.set(r.replacesReadingId, r);
    }
  const chain = [root];
  const visited = new Set([root.id]);
  for (
    let next = byPrevious.get(chain.at(-1)!.id);
    next;
    next = byPrevious.get(next.id)
  ) {
    if (visited.has(next.id))
      throw new ConflictException("Cyclic correction chain");
    chain.push(next);
    visited.add(next.id);
  }
  return chain;
}
