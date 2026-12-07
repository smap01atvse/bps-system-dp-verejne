import { Outbox } from "./Outbox";
import "fake-indexeddb/auto";
import { it, expect, vi, afterEach } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { getLocal, putLocal, clearAccount, localEntries } from "./local-store";
import { saveDraft, pendingDrafts, syncDraft } from "./outbox";
import { api } from "../../shared/api/auth";
import { QrScanner } from "./QrScanner";
vi.mock("../../shared/api/auth", () => ({
  api: vi.fn(),
  accountKey: () => "tenant/user-a",
}));
afterEach(async () => {
  cleanup();
  await clearAccount("tenant/user-a");
  await clearAccount("tenant/user-b");
  vi.clearAllMocks();
});
it("isolates drafts by account and deletes only the logging-out account", async () => {
  await putLocal("tenant/user-a", "draft", { comment: "A" });
  await putLocal("tenant/user-b", "draft", { comment: "B" });
  expect(await getLocal("tenant/user-a", "draft")).toEqual({ comment: "A" });
  await clearAccount("tenant/user-a");
  expect(await getLocal("tenant/user-a", "draft")).toBeUndefined();
  expect(await getLocal("tenant/user-b", "draft")).toEqual({ comment: "B" });
});
it("never reports server success on network loss and retries the exact operation ID and version", async () => {
  vi.mocked(api)
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce({ id: "e", version: 2 });
  const body = {
    expectedVersion: 1,
    items: [
      {
        occurrenceId: "o",
        outcome: "OK" as const,
        comment: null,
        numericValue: null,
      },
    ],
  };
  await expect(saveDraft("e", body, "Kontrola")).rejects.toThrow(
    "pouze v tomto zařízení",
  );
  const [pending] = await pendingDrafts();
  expect(pending).toBeDefined();
  expect(pending!.value.body.expectedVersion).toBe(1);
  const first = vi.mocked(api).mock.calls[0]![1]!.body;
  await syncDraft(pending!.key, pending!.value);
  expect(vi.mocked(api).mock.calls[1]![1]!.body).toBe(first);
  expect(await pendingDrafts()).toHaveLength(0);
});
it("preserves a conflicting draft and prevents another operation on the same execution", async () => {
  vi.mocked(api).mockRejectedValue(new Error("Conflict"));
  const body = {
    expectedVersion: 4,
    items: [
      {
        occurrenceId: "o",
        outcome: "INFO" as const,
        comment: "Text",
        numericValue: null,
      },
    ],
  };
  await expect(saveDraft("e", body, "Kontrola")).rejects.toThrow();
  const [pending] = await pendingDrafts();
  await expect(syncDraft(pending!.key, pending!.value)).rejects.toThrow(
    "Conflict",
  );
  await expect(saveDraft("e", body, "Kontrola")).rejects.toThrow(
    "neodeslaný koncept",
  );
  expect(await pendingDrafts()).toHaveLength(1);
});
it("expired cache data cannot authorize offline use but remains inspectable for draft recovery", async () => {
  await putLocal("tenant/user-a", "cache:/me", { id: "user" });
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now + 25 * 3600000);
  expect(await getLocal("tenant/user-a", "cache:/me")).toBeUndefined();
  expect((await localEntries("tenant/user-a", "cache:"))[0]!.expired).toBe(
    true,
  );
  vi.restoreAllMocks();
});
it("verifies a manually entered label against the selected device", async () => {
  vi.mocked(api).mockResolvedValue({ deviceIds: ["device"] });
  const verified = vi.fn();
  render(
    <QrScanner
      executionId="execution"
      deviceId="device"
      name="Čerpadlo"
      verified={verified}
    />,
  );
  fireEvent.click(screen.getByText("Zadat kód ze štítku"));
  fireEvent.change(screen.getByLabelText("Náhradní zadání kódu ze štítku"), {
    target: { value: "VYS00001" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ověřit kód" }));
  await waitFor(() => expect(verified).toHaveBeenCalledWith(["device"]));
  expect(JSON.parse(String(vi.mocked(api).mock.calls[0]![1]!.body))).toEqual({
    deviceId: "device",
    code: "VYS00001",
  });
});

it("expired pending operation cannot be renewed by calling synchronization directly", async()=>{
 vi.mocked(api).mockRejectedValue(new Error("offline"));
 await expect(saveDraft("old",{expectedVersion:1,items:[{occurrenceId:"o",outcome:"OK",comment:null,numericValue:null}]},"Starý koncept")).rejects.toThrow();
 const [row]=await pendingDrafts();const now=Date.now();const clock=vi.spyOn(Date,"now").mockReturnValue(now+25*3600000);vi.mocked(api).mockClear();
 try{await expect(syncDraft(row!.key,row!.value)).rejects.toThrow("není dostupný");expect(api).not.toHaveBeenCalled();expect((await pendingDrafts())[0]!.expired).toBe(true);}finally{clock.mockRestore();}
});

it("rehydrates the offline outbox after remount and synchronizes the persisted operation once", async () => {
 vi.mocked(api).mockRejectedValueOnce(new TypeError("offline"));
 const body = { expectedVersion: 1, items: [{ occurrenceId: "o", outcome: "INFO" as const, comment: "Pozorování bez spojení", numericValue: null }] };
 await expect(saveDraft("offline-execution", body, "Offline kontrola")).rejects.toThrow();
 const originalRequest = vi.mocked(api).mock.calls[0]![1]!.body;
 const first = render(<Outbox />);
 await screen.findByText("Offline kontrola");
 first.unmount();
 render(<Outbox />);
 await screen.findByText("Offline kontrola");
 vi.mocked(api).mockResolvedValue({ id: "offline-execution", version: 2 });
 fireEvent.click(screen.getByRole("button", { name: "Synchronizovat" }));
 await waitFor(() => expect(screen.queryByRole("region", { name: "Místní fronta" })).toBeNull());
 expect(vi.mocked(api).mock.calls).toHaveLength(2);
 expect(vi.mocked(api).mock.calls[1]![1]!.body).toBe(originalRequest);
 expect(await pendingDrafts()).toHaveLength(0);
});
