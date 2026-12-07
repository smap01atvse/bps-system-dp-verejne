import { accountKey } from "../../shared/api/auth";
import { saveExecutionResults } from "../../shared/api/api-client";
import { localEntries, putLocal, removeLocal } from "./local-store";
type Body = Parameters<typeof saveExecutionResults>[1];
export type Pending = {
  executionId: string;
  body: Body;
  title: string;
  error?: string;
};
export const pendingDrafts = () =>
  accountKey()
    ? localEntries<Pending>(accountKey(), "pending:")
    : Promise.resolve([]);
export async function hasPending() {
  return (await pendingDrafts()).length > 0;
}
export async function saveDraft(
  executionId: string,
  body: Body,
  title: string,
) {
  const account = accountKey();
  if (!account) return saveExecutionResults(executionId, body); // test/nonpersistent adapter
  const rows = await pendingDrafts();
  if (rows.some((r) => r.value.executionId === executionId))
    throw new Error(
      "Okruh má neodeslaný koncept. Nejprve jej synchronizujte nebo zahoďte v místní frontě.",
    );
  if (rows.length >= 100)
    throw new Error("Místní fronta je plná (100 konceptů).");
  const payload = {
    ...body,
    operationId: crypto.randomUUID(),
    capturedAt: new Date().toISOString(),
  };
  const key = `pending:${payload.operationId}`;
  await putLocal(account, key, {
    executionId,
    body: payload,
    title,
  } satisfies Pending);
  try {
    const result = await saveExecutionResults(executionId, payload);
    await removeLocal(account, key);
    return result;
  } catch (e) {
    await putLocal(account, key, {
      executionId,
      body: payload,
      title,
      error: e instanceof Error ? e.message : "Chyba připojení.",
    } satisfies Pending);
    throw new Error(
      "Koncept zůstal pouze v tomto zařízení. Server uložení nepotvrdil. Použijte místní frontu; při konfliktu koncept porovnejte s aktuálním stavem.",
    );
  }
}
export async function syncDraft(key: string, value: Pending) {
  const account = accountKey();
  if (!account) throw new Error("Přihlaste se znovu.");
  const current = (await pendingDrafts()).find((row) => row.key === key);
  if (!current || current.expired) throw new Error("Koncept již není dostupný k synchronizaci; prohlédněte jeho obsah.");
  try {
    const result = await saveExecutionResults(value.executionId, current.value.body);
    if (account !== accountKey()) throw new Error("Účet se změnil.");
    await putLocal(account, `cache:/executions/${value.executionId}`, result);
    await removeLocal(account, key);
    window.dispatchEvent(new Event("bps-synced"));
  } catch (e) {
    await putLocal(account, key, {
      ...value,
      error: e instanceof Error ? e.message : "Chyba připojení.",
    });
    throw e;
  }
}
