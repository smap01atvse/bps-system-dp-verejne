import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { DeviceForm } from "./DeviceForm";
import {
  createDevice,
  updateDevice,
  addDeviceDocument,
  listDevices,
} from "../../shared/api/api-client";
vi.mock("../../shared/api/api-client", () => ({
  createDevice: vi.fn(),
  updateDevice: vi.fn(),
  addDeviceDocument: vi.fn(),
}));
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};
const item = {
  id: "d1",
  name: "Čerpadlo",
  code: "CER",
  version: 1,
  active: true,
  qrCode: "VYS00001",
  locationId: null,
} as Awaited<ReturnType<typeof listDevices>>[number];
const form = () =>
  screen.getByRole("button", { name: "Uložit" }).closest("form")!;
it("uses a valid Unicode-sets HTML pattern for a device code", () => {
  render(<DeviceForm item={item} plantId="p1" locations={[]} close={vi.fn()} saved={vi.fn()} />);
  const pattern = (screen.getByLabelText("Kód *") as HTMLInputElement).pattern;
  const expression = new RegExp(`^(?:${pattern})$`, "v");
  expect(expression.test("rc_2-A")).toBe(true);
  expect(expression.test("rc/2")).toBe(false);
});
it("requires a reason for a manually changed QR and sends the new code with optimistic version", async () => {
  const saved = vi.fn();
  vi.mocked(updateDevice).mockResolvedValue({ ...item, qrCode: "NEW-QR", version: 2 });
  render(<DeviceForm item={item} plantId="p1" locations={[]} close={vi.fn()} saved={saved} />);
  fireEvent.change(screen.getByLabelText("QR kód"), { target: { value: "NEW-QR" } });
  fireEvent.submit(form());
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Vyplňte důvod změny QR kódu.");
  expect(updateDevice).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Důvod změny QR kódu *"), { target: { value: "Nový provozní štítek" } });
  fireEvent.submit(form());
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(updateDevice).toHaveBeenCalledWith(item.id, expect.objectContaining({
    qrCode: "NEW-QR", qrChangeReason: "Nový provozní štítek", expectedVersion: 1,
  }));
});
it("does not repeat QR rotation when retrying a failed documentation upload", async () => {
  vi.mocked(updateDevice).mockResolvedValue({ ...item, qrCode: "NEW-QR", version: 2 });
  vi.mocked(addDeviceDocument).mockRejectedValueOnce(new Error("Výpadek")).mockResolvedValueOnce({} as never);
  const saved = vi.fn();
  render(<DeviceForm item={item} plantId="p1" locations={[]} close={vi.fn()} saved={saved} />);
  fireEvent.change(screen.getByLabelText("QR kód"), { target: { value: "NEW-QR" } });
  fireEvent.change(screen.getByLabelText("Důvod změny QR kódu *"), { target: { value: "Výměna" } });
  fireEvent.change(screen.getByLabelText("Vložit odkaz na dokumentaci"), { target: { value: "https://example.invalid/manual" } });
  fireEvent.submit(form());
  await screen.findByRole("alert");
  fireEvent.submit(form());
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(updateDevice).toHaveBeenCalledOnce();
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("rejects a non-HTTPS document before changing the device", async () => {
  render(
    <DeviceForm
      item={item}
      plantId="p1"
      locations={[]}
      close={vi.fn()}
      saved={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText("Vložit odkaz na dokumentaci"), {
    target: { value: "http://example.invalid/manual" },
  });
  fireEvent.submit(form());
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain("HTTPS"),
  );
  expect(updateDevice).not.toHaveBeenCalled();
  expect(addDeviceDocument).not.toHaveBeenCalled();
});
it("retries an unconfirmed link with the same UUID without saving device metadata twice", async () => {
  vi.mocked(updateDevice).mockResolvedValue({ ...item, version: 2 });
  vi.mocked(addDeviceDocument)
    .mockRejectedValueOnce(new Error("Výpadek"))
    .mockResolvedValueOnce({} as Awaited<ReturnType<typeof addDeviceDocument>>);
  const saved = vi.fn();
  render(
    <DeviceForm
      item={item}
      plantId="p1"
      locations={[]}
      close={vi.fn()}
      saved={saved}
    />,
  );
  fireEvent.change(screen.getByLabelText("Vložit odkaz na dokumentaci"), {
    target: { value: "https://docs.example.invalid/manual" },
  });
  fireEvent.submit(form());
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain(
      "Údaje zařízení byly uloženy",
    ),
  );
  expect(saved).not.toHaveBeenCalled();
  fireEvent.submit(form());
  await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
  expect(updateDevice).toHaveBeenCalledTimes(1);
  expect(vi.mocked(addDeviceDocument).mock.calls[1]![1]).toEqual(
    vi.mocked(addDeviceDocument).mock.calls[0]![1],
  );
});
it("refreshes the list when closing a newly created device after an unsuccessful document upload", async () => {
  vi.mocked(createDevice).mockResolvedValue(item);
  vi.mocked(addDeviceDocument).mockRejectedValue(new Error("Výpadek"));
  const saved = vi.fn(),
    close = vi.fn();
  render(
    <DeviceForm plantId="p1" locations={[]} close={close} saved={saved} />,
  );
  fireEvent.change(screen.getByLabelText("Název zařízení *"), {
    target: { value: "Čerpadlo" },
  });
  fireEvent.change(screen.getByLabelText("Kód *"), {
    target: { value: "CER" },
  });
  fireEvent.change(screen.getByLabelText("Vložit odkaz na dokumentaci"), {
    target: { value: "https://docs.example.invalid/manual" },
  });
  fireEvent.submit(form());
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain(
      "Údaje zařízení byly uloženy",
    ),
  );
  expect((screen.getByLabelText("QR kód") as HTMLInputElement).value).toBe(
    "VYS00001",
  );
  fireEvent.click(screen.getByRole("button", { name: "Zavřít" }));
  expect(saved).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  expect(createDevice).toHaveBeenCalledTimes(1);
});
