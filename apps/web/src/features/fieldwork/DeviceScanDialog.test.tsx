import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { DeviceScanDialog } from "./DeviceScanDialog";
import {
  listDevices,
  startGroupExecution,
  verifyDeviceQr,
  getDailyPlan,
} from "../../shared/api/api-client";
vi.mock("../../shared/api/api-client", () => ({
  listDevices: vi.fn(),
  startGroupExecution: vi.fn(),
  verifyDeviceQr: vi.fn(),
}));
type Group = Awaited<ReturnType<typeof getDailyPlan>>["groups"][number];
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};
const group = (id = "g1"): Group =>
  ({
    id,
    name: `Okruh ${id}`,
    performerId: "u1",
    canStart: true,
    executionId: null,
    state: null,
    items: [{ deviceId: "d1", deviceName: "Čerpadlo" }],
  }) as Group;
const device = {
  id: "d1",
  qrCode: "VYS00001",
  qrIdentifier: "00000000-0000-4000-8000-000000000001",
};
const devices = () =>
  vi
    .mocked(listDevices)
    .mockResolvedValue([device] as Awaited<ReturnType<typeof listDevices>>);
async function enter() {
  fireEvent.click(screen.getByText("Zadat kód ze štítku"));
  fireEvent.change(screen.getByLabelText("Náhradní zadání kódu ze štítku"), {
    target: { value: "VYS00001" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ověřit kód" }));
}
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("does not start or verify a device outside own assigned work", async () => {
  devices();
  render(
    <DeviceScanDialog
      plantId="p1"
      actorId="u1"
      groups={[{ ...group(), performerId: "other" }]}
      close={vi.fn()}
      verified={vi.fn()}
    />,
  );
  await enter();
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain("QR neodpovídá"),
  );
  expect(startGroupExecution).not.toHaveBeenCalled();
  expect(verifyDeviceQr).not.toHaveBeenCalled();
});
it("selects the scanned device and unlocks only after server verification", async () => {
  devices();
  vi.mocked(startGroupExecution).mockResolvedValue({ id: "e1" } as Awaited<
    ReturnType<typeof startGroupExecution>
  >);
  vi.mocked(verifyDeviceQr).mockResolvedValue({ deviceIds: ["d1"] });
  const verified = vi.fn();
  render(
    <DeviceScanDialog
      plantId="p1"
      actorId="u1"
      groups={[group()]}
      close={vi.fn()}
      verified={verified}
    />,
  );
  await enter();
  await waitFor(() =>
    expect(verified).toHaveBeenCalledWith({ groupId: "g1", deviceId: "d1" }),
  );
  expect(startGroupExecution).toHaveBeenCalledWith("g1", {});
  expect(verifyDeviceQr).toHaveBeenCalledWith("e1", {
    deviceId: "d1",
    code: "VYS00001",
  });
});
it("reuses the started execution after a failed QR response and does not unlock early", async () => {
  devices();
  vi.mocked(startGroupExecution).mockResolvedValue({ id: "e1" } as Awaited<
    ReturnType<typeof startGroupExecution>
  >);
  vi.mocked(verifyDeviceQr)
    .mockRejectedValueOnce(new Error("Ztracená odpověď"))
    .mockResolvedValueOnce({ deviceIds: ["d1"] });
  const verified = vi.fn();
  render(
    <DeviceScanDialog
      plantId="p1"
      actorId="u1"
      groups={[group()]}
      close={vi.fn()}
      verified={verified}
    />,
  );
  await enter();
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain("Ztracená odpověď"),
  );
  expect(verified).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Ověřit kód" }));
  await waitFor(() => expect(verified).toHaveBeenCalledTimes(1));
  expect(startGroupExecution).toHaveBeenCalledTimes(1);
});
it("requires choosing an assigned group when the same device occurs in more than one", async () => {
  devices();
  vi.mocked(startGroupExecution).mockResolvedValue({ id: "e2" } as Awaited<
    ReturnType<typeof startGroupExecution>
  >);
  vi.mocked(verifyDeviceQr).mockResolvedValue({ deviceIds: ["d1"] });
  render(
    <DeviceScanDialog
      plantId="p1"
      actorId="u1"
      groups={[group(), group("g2")]}
      close={vi.fn()}
      verified={vi.fn()}
    />,
  );
  await enter();
  await screen.findByRole("button", { name: "Okruh g2" });
  expect(startGroupExecution).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Okruh g2" }));
  await waitFor(() => expect(verifyDeviceQr).toHaveBeenCalled());
  expect(startGroupExecution).toHaveBeenCalledWith("g2", {});
});
