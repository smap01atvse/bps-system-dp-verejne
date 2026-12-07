import { Prisma, PrismaClient } from "@prisma/client";
import { setTimeout } from "node:timers/promises";
/** Retry the entire transaction only; callbacks must have no external side effects. */
export async function serializable<T>(
  db: PrismaClient,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  timeoutMs = 5000,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: timeoutMs,
      });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2034" ||
        attempt >= 2
      )
        throw error;
      await setTimeout(20 + Math.random() * 60);
    }
  }
}
