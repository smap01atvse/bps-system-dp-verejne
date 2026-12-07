// Private drafts are scoped by tenant/account. Tokens are never stored here.
const DB = "bps-fieldwork-v1";
const TTL = 24 * 60 * 60 * 1000;
type Row = { key: string; account: string; expires: number; value: unknown };
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("records", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("records", mode),
        request = action(tx.objectStore("records"));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () =>
        reject(tx.error ?? new Error("Místní úložiště není dostupné."));
    });
  } finally {
    db.close();
  }
}
export async function putLocal(account: string, key: string, value: unknown) {
  if (!account) throw new Error("Chybí přihlášený účet.");
  if (!key.startsWith("pending:")) {
    const rows = (await run("readonly", (s) => s.getAll())) as Row[];
    const cache = rows
      .filter(
        (r) =>
          r.account === account && !r.key.startsWith(`${account}:pending:`),
      )
      .sort((a, b) => a.expires - b.expires);
    for (const row of cache.filter(
      (r, i) => r.expires < Date.now() || i < cache.length - 199,
    ))
      await run("readwrite", (s) => s.delete(row.key));
  }
  await run("readwrite", (s) =>
    s.put({
      key: `${account}:${key}`,
      account,
      expires: Date.now() + TTL,
      value,
    } satisfies Row),
  );
  window.dispatchEvent(new Event("bps-local-change"));
}
export async function getLocal<T>(
  account: string,
  key: string,
): Promise<T | undefined> {
  if (!account) return;
  const row = (await run("readonly", (s) => s.get(`${account}:${key}`))) as
    | Row
    | undefined;
  if (!row || row.expires < Date.now()) return;
  return row.value as T;
}
export async function removeLocal(account: string, key: string) {
  await run("readwrite", (s) => s.delete(`${account}:${key}`));
  window.dispatchEvent(new Event("bps-local-change"));
}
export async function localEntries<T>(
  account: string,
  prefix: string,
): Promise<{ key: string; value: T; expired: boolean }[]> {
  const rows = (await run("readonly", (s) => s.getAll())) as Row[];
  return rows
    .filter(
      (r) => r.account === account && r.key.startsWith(`${account}:${prefix}`),
    )
    .map((r) => ({
      key: r.key.slice(account.length + 1),
      value: r.value as T,
      expired: r.expires < Date.now(),
    }));
}
export async function clearAccount(account: string) {
  for (const row of await localEntries(account, ""))
    await removeLocal(account, row.key);
}
