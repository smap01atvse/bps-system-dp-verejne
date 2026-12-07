import { DailyPlanPage } from "./features/executions/DailyPlanPage";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  within,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "./app/App";
import { Dashboard } from "./app/Dashboard";
import { api, initializeAuth } from "./shared/api/auth";
vi.mock("./shared/api/auth", () => ({
  api: vi.fn(), accountKey:()=>"",
  initializeAuth: vi.fn(),
  authConfigured: false,
  login: vi.fn(),
  logout: vi.fn(),
}));
const plant = {
  id: "plant-a",
  code: "A",
  name: "BPS A",
  timeZone: "Europe/Prague",
  active: true,
  version: 1,
};
const user = {
  id: "u1",
  objectId: "oid",
  displayName: "Operátor A",
  roleCode: "OPERATOR",
  active: true,
  version: 4,
  editable: true,
  memberships: [{ plantId: plant.id, active: true }],
};
beforeEach(() => {
  vi.mocked(initializeAuth).mockResolvedValue(false);
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.includes("/plan?")
        ? {
            plantId: plant.id,
            date: "2026-11-19",
            today: "2026-11-19",
            serverTime: "2026-11-19T08:00:00Z",
            timeZone: "Europe/Prague",
            groups: [],
          }
        : path.startsWith("/tasks?")
          ? {
              items: [],
              page: 1,
              total: 0,
              today: "2026-11-19",
              timeZone: "Europe/Prague",
            }
          : path.startsWith("/users?")
            ? { items: [user], page: 1, total: 1 }
            : [],
  );
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("does not offer a fake login or business data without Entra configuration", async () => {
  render(<App />);
  expect(await screen.findByText(/Firemní přihlášení zatím/)).toBeTruthy();
  expect(api).not.toHaveBeenCalled();
});
it("saves user edits with expected version and reloads after success", async () => {
  render(
    <Dashboard me={{ id: "admin", displayName: "Testovací uživatel", roleCode: "ADMIN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Správa uživatelů" }));
  fireEvent.click(await screen.findByRole("button", { name: "Upravit" }));
  fireEvent.change(screen.getByLabelText("Jméno"), {
    target: { value: "Nové jméno" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/users/u1", {
      method: "PATCH",
      body: JSON.stringify({
        displayName: "Nové jméno",
        roleCode: "OPERATOR",
        active: true,
        expectedVersion: 4,
      }),
    }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("keeps form and unsaved values on conflict", async () => {
  render(
    <Dashboard me={{ id: "admin", displayName: "Testovací uživatel", roleCode: "ADMIN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Správa uživatelů" }));
  fireEvent.click(await screen.findByRole("button", { name: "Upravit" }));
  vi.mocked(api).mockRejectedValueOnce(new Error("Konflikt verze"));
  fireEvent.change(screen.getByLabelText("Jméno"), {
    target: { value: "Neztratit" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Konflikt verze",
  );
  expect((screen.getByLabelText("Jméno") as HTMLInputElement).value).toBe(
    "Neztratit",
  );
});
it("operator sees no user management or create controls", async () => {
  render(
    <Dashboard
      me={{ id: "operator", displayName: "Testovací uživatel", roleCode: "OPERATOR", plants: [plant] }}
    />,
  );
  await screen.findByRole("heading", { name: "Denní plán kontrol" });
  expect(screen.queryByRole("button", { name: "Správa uživatelů" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Nová BPS" })).toBeNull();
});
it("preserves plant and location forms across feature navigation", async () => {
  render(
    <Dashboard me={{ id: "admin", displayName: "Testovací uživatel", roleCode: "ADMIN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Správa uživatelů" }));
  fireEvent.click(screen.getByRole("button", { name: "Bioplynové stanice" }));
  fireEvent.click(await screen.findByRole("button", { name: "Upravit" }));
  fireEvent.change(screen.getByLabelText("Název"), {
    target: { value: "BPS changed" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/plants/plant-a", {
      method: "PATCH",
      body: JSON.stringify({
        code: "A",
        name: "BPS changed",
        timeZone: "Europe/Prague",
        active: true,
        expectedVersion: 1,
      }),
    }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "Lokality" }));
  fireEvent.click(await screen.findByRole("button", { name: "Nová lokalita" }));
  fireEvent.change(screen.getByLabelText("Kód"), { target: { value: "HALL" } });
  fireEvent.change(screen.getByLabelText("Název"), {
    target: { value: "Hala" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/locations", {
      method: "POST",
      body: JSON.stringify({ code: "HALL", name: "Hala", plantId: "plant-a" }),
    }),
  );
});
it("membership form changes only the selected plant with version", async () => {
  render(
    <Dashboard me={{ id: "admin", displayName: "Testovací uživatel", roleCode: "ADMIN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Správa uživatelů" }));
  fireEvent.click(await screen.findByRole("button", { name: "Přístup k BPS" }));
  fireEvent.click(screen.getByLabelText("Povolený přístup"));
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/users/u1/plants/plant-a", {
      method: "PATCH",
      body: JSON.stringify({ active: false, expectedVersion: 4 }),
    }),
  );
});
it("supervisor creates a device without a client supplied QR identity", async () => {
  render(
    <Dashboard me={{ id: "sup", displayName: "Testovací uživatel", roleCode: "SUPERVISOR", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Zařízení" }));
  fireEvent.click(await screen.findByRole("button", { name: "Nové zařízení" }));
  fireEvent.change(screen.getByLabelText("Kód *"), { target: { value: "WAP" } });
  fireEvent.change(screen.getByLabelText("Název zařízení *"), {
    target: { value: "WAP Kärcher" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Uložit" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/devices", {
      method: "POST",
      body: JSON.stringify({
        code: "WAP",
        name: "WAP Kärcher",
        locationId: null,
        plantId: "plant-a",
      }),
    }),
  );
});
it("technician edits schedule but cannot create catalog definitions; conflict preserves input", async () => {
  const group = {
    id: "g1",
    plantId: plant.id,
    code: "G",
    name: "Hala",
    active: true,
    version: 4,
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/task-groups?")
        ? [group]
        : path === "/task-groups/g1/assignments"
          ? {
              groupVersion: 4,
              today: "2026-11-18",
              timeZone: "Europe/Prague",
              items: [],
            }
          : path === "/task-groups/g1/performers"
            ? [{ id: "u1", displayName: "Operátor A", roleCode: "OPERATOR" }]
            : [],
  );
  render(
    <Dashboard me={{ id: "tech", displayName: "Testovací uživatel", roleCode: "TECHNICIAN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Okruhy úkolů" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Rozpis vykonavatelů" }),
  );
  expect(screen.queryByRole("button", { name: "Nový okruh" })).toBeNull();
  fireEvent.change(await screen.findByLabelText("Vykonavatel"), {
    target: { value: "u1" },
  });
  fireEvent.change(screen.getByLabelText("Důvod změny"), {
    target: { value: "Zástup" },
  });
  vi.mocked(api).mockRejectedValueOnce(new Error("Konflikt verze"));
  fireEvent.click(screen.getByRole("button", { name: "Uložit rozpis" }));
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Konflikt verze",
  );
  expect(
    (screen.getByLabelText("Důvod změny") as HTMLTextAreaElement).value,
  ).toBe("Zástup");
  expect(api).toHaveBeenCalledWith("/task-groups/g1/assignment-range", {
    method: "PUT",
    body: JSON.stringify({
      performerId: "u1",
      fromDate: "2026-11-19",
      toDate: null,
      reason: "Zástup",
      expectedGroupVersion: 4,
    }),
  });
});
it("previews calendar dates and publishes a new immutable task definition", async () => {
  const group = {
    id: "g1",
    plantId: plant.id,
    code: "G",
    name: "Příjmová hala",
    active: true,
    version: 1,
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/tasks?")
        ? {
            items: [],
            total: 0,
            page: 1,
            today: "2026-11-18",
            timeZone: "Europe/Prague",
          }
        : path.startsWith("/task-groups?")
          ? [group]
          : path.startsWith("/devices?")
            ? [{ id: "d1", name: "WAP Kärcher", active: true }]
            : path === "/tasks/preview"
              ? {
                  dates: ["2026-11-19", "2026-11-20"],
                  today: "2026-11-18",
                  timeZone: "Europe/Prague",
                }
              : [],
  );
  render(
    <Dashboard me={{ id: "sup", displayName: "Testovací uživatel", roleCode: "SUPERVISOR", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Seznam kontrol" }));
  await waitFor(() =>
    expect(
      (screen.getByRole("button", { name: "Nová kontrola" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: "Nová kontrola" }));
  fireEvent.change(screen.getByLabelText("Kontrolní okruh"), {
    target: { value: "g1" },
  });
  fireEvent.change(screen.getByLabelText("Zařízení"), {
    target: { value: "d1" },
  });
  fireEvent.change(screen.getByLabelText("Název kontroly"), {
    target: { value: "Kontrola WAP" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Zobrazit termíny" }));
  expect(await screen.findByText("2026-11-19, 2026-11-20")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Publikovat definici" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/tasks", {
      method: "POST",
      body: JSON.stringify({
        plantId: plant.id,
        taskGroupId: "g1",
        deviceId: "d1",
        definition: {
          name: "Kontrola WAP",
          instructions: "",
          effectiveFromDate: "2026-11-19",
          enabled: true,
          required: true,
          valueKind: "NONE",
          unit: null,
          scale: null,
          scheduleKind: "RECURRING",
          intervalUnit: "DAY",
          intervalCount: 1,
          anchorDate: "2026-11-19",
        },
      }),
    }),
  );
});
it("manager reads task definitions without publication controls", async () => {
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/tasks?")
        ? {
            items: [],
            total: 0,
            page: 1,
            today: "2026-11-18",
            timeZone: "Europe/Prague",
          }
        : [],
  );
  render(
    <Dashboard me={{ id: "manager", displayName: "Testovací uživatel", roleCode: "MANAGER", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Seznam kontrol" }));
  await screen.findByText("Žádné definice úkolů.");
  expect(screen.queryByRole("button", { name: "Nová kontrola" })).toBeNull();
});
it("technical group and device open the selected task form and start only the assigned group", async () => {
  const summary = {
    total: 1,
    required: 1,
    remainingRequired: 1,
    documented: 0,
    physicallyPerformed: 0,
    ok: 0,
    minor: 0,
    major: 0,
    info: 0,
  };
  const item = {
    occurrenceId: "o1",
    taskId: "t1",
    deviceId: "d1",
    deviceName: "Original device",
    required: true,
    definition: {
      name: "Kontrola WAP",
      revision: 1,
      instructions: "Zkontrolujte zařízení",
    },
    result: null,
  };
  const group = {
    id: "g1",
    name: "Příjmová hala",
    active: true,
    assignmentStatus: "ASSIGNED",
    performerId: "u1",
    performerName: "Operátor A",
    executionId: null,
    state: null,
    canStart: true,
    summary,
    items: [item],
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/plants/plant-a/plan?")
        ? {
            plantId: plant.id,
            date: "2026-11-18",
            today: "2026-11-18",
            timeZone: "Europe/Prague",
            serverTime: "2026-11-18T12:00:00Z",
            groups: [group],
          }
        : path === "/task-groups/g1/executions/start"
          ? { id: "e1" }
          : path === "/executions/e1"
            ? {
                id: "e1",
                groupName: "Příjmová hala",
                businessDate: "2026-11-18",
                timeZone: "Europe/Prague",
                state: "DRAFT",
                canEdit: true,
                dayClosed: false,
                summary,
                items: [item],
              }
            : [],
  );
  render(
    <Dashboard me={{ id: "u1", displayName: "Testovací uživatel", roleCode: "OPERATOR", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Technický pohled" }));
  fireEvent.click(await screen.findByRole("button", { name: /Kontrola WAP/ }));
  await screen.findByRole("dialog");
  expect(await screen.findByText("Zkontrolujte zařízení")).toBeTruthy();
  expect(screen.getByRole("radio", { name: "Bez závady" })).toHaveProperty(
    "checked",
    false,
  );
  expect(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  ).toHaveProperty("disabled", true);
  expect(api).toHaveBeenCalledWith("/task-groups/g1/executions/start", {
    method: "POST",
    body: "{}",
  });
});
it("daily plan shows unassigned groups without offering a start override to administrators", async () => {
  const summary = {
    total: 0,
    required: 0,
    remainingRequired: 0,
    documented: 0,
    physicallyPerformed: 0,
    ok: 0,
    minor: 0,
    major: 0,
    info: 0,
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/plants/plant-a/plan?")
        ? {
            plantId: plant.id,
            date: "2026-11-18",
            today: "2026-11-18",
            timeZone: "Europe/Prague",
            serverTime: "2026-11-18T12:00:00Z",
            groups: [
              {
                id: "g1",
                name: "Hala",
                assignmentStatus: "UNASSIGNED",
                performerId: null,
                performerName: null,
                executionId: null,
                state: null,
                canStart: false,
                summary,
                items: [],
              },
            ],
          }
        : [],
  );
  render(<DailyPlanPage plantId={plant.id} actorId="admin" />);
  expect(
    await screen.findByText("Nepřiřazeno — zahájení blokováno"),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Zahájit okruh" })).toBeNull();
});
it("task list separates currently effective and future published definitions", async () => {
  const current = {
    name: "Dnešní kontrola",
    revision: 1,
    effectiveFromDate: "2026-11-01",
    required: true,
    enabled: true,
  };
  const future = {
    ...current,
    name: "Budoucí změna",
    revision: 2,
    effectiveFromDate: "2026-12-01",
    required: false,
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path === "/plants"
      ? [plant]
      : path.startsWith("/tasks?")
        ? {
            items: [
              {
                id: "t1",
                groupName: "Hala",
                deviceName: "Stroj",
                currentVersion: current,
                latestVersion: future,
              },
            ],
            total: 1,
            page: 1,
            today: "2026-11-18",
            timeZone: "Europe/Prague",
          }
        : [],
  );
  render(
    <Dashboard me={{ id: "sup", displayName: "Testovací uživatel", roleCode: "SUPERVISOR", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Seznam kontrol" }));
  expect(
    await screen.findByRole("cell", { name: /Dnešní kontrola/ }),
  ).toBeTruthy();
  expect(screen.queryByRole("cell", { name: /Budoucí změna/ })).toBeNull();
  expect(screen.getByAltText("Povinná kontrola")).toBeTruthy();
  expect(screen.getByAltText("Aktivní")).toBeTruthy();
});
it("reading form preserves the operation ID after an uncertain response and never sends client time", async () => {
  const original = vi.mocked(api).getMockImplementation()!;
  vi.mocked(api).mockImplementation(async (path, init) =>
    path.startsWith("/devices?")
      ? [{ id: "d1", name: "WAP", active: true }]
      : path.startsWith("/devices/d1/readings?")
        ? { items: [], total: 0, page: 1 }
        : original(path, init),
  );
  render(
    <Dashboard me={{ id: "op", displayName: "Testovací uživatel", roleCode: "OPERATOR", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Historie motohodin" }));
  await waitFor(() =>
    expect(
      (screen.getByRole("button", { name: "Nový odečet" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: "Nový odečet" }));
  expect(screen.queryByText(/Povolit odůvodněný pokles/)).toBeNull();
  fireEvent.change(screen.getByLabelText("Motohodiny (h)"), {
    target: { value: "0" },
  });
  vi.mocked(api).mockRejectedValueOnce(new Error("Síťová chyba"));
  fireEvent.click(screen.getByRole("button", { name: "Uložit odečet" }));
  await screen.findByText("Síťová chyba");
  fireEvent.click(screen.getByRole("button", { name: "Uložit odečet" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const calls = vi
    .mocked(api)
    .mock.calls.filter(
      ([p, init]) => p === "/devices/d1/readings" && init?.method === "POST",
    );
  expect(calls.length).toBe(2);
  const a = JSON.parse(calls[0]![1]!.body as string),
    b = JSON.parse(calls[1]![1]!.body as string);
  expect(a).toEqual(b);
  expect(a.valueHours).toBe("0");
  expect(a.observedAt).toBeUndefined();
});

it("main views preserve the operations tab and keep administration out of the technical view", async () => {
  render(
    <Dashboard me={{ id: "admin", displayName: "Testovací uživatel", roleCode: "ADMIN", plants: [plant] }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Správa uživatelů" }));
  await screen.findByRole("button", { name: "Přístup k BPS" });
  fireEvent.click(screen.getByRole("button", { name: "Technický pohled" }));
  await screen.findByRole("heading", { name: "Denní plán kontrol" });
  expect(
    screen.queryByRole("navigation", { name: "Správa provozu" }),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: "Nová BPS" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Správa provozu" }));
  expect(
    screen.getByRole("button", { name: "Správa uživatelů" }).getAttribute("aria-current"),
  ).toBe("page");
  await screen.findByRole("button", { name: "Přístup k BPS" });
  expect(
    within(screen.getByRole("navigation",{name:"Pohled aplikace"})).getByRole("button", { name: "Servisní inspekce" }),
  ).toHaveProperty("disabled", false);
  expect(screen.queryByRole("button", { name: "Poznámky" })).toBeNull();
});

it("operations omit the deferred plan screen; filters and tomorrow action use the current server date", async () => {
  const original=vi.mocked(api).getMockImplementation()!;
  const version={name:"Kontrola čerpadla",revision:1,required:true,enabled:true};
  const task={id:"t1",currentVersion:version,latestVersion:version,scheduledTomorrow:false,lastResult:null};
  vi.mocked(api).mockImplementation(async(path,init)=> {
    if(path.startsWith("/tasks?")) return {items:[task],total:1,page:1,pageSize:20,today:"2026-11-23",timeZone:"Europe/Prague"};
    if(path.startsWith("/devices?")) return [{id:"d1",name:"Čerpadlo",active:true}];
    if(path==="/tasks/t1/tomorrow") return {id:"s1",taskId:"t1",date:"2026-11-24",postponed:true};
    return original(path,init);
  });
  render(<Dashboard me={{id:"admin",displayName:"Testovací uživatel",roleCode:"ADMIN",plants:[plant]}}/>);
  await screen.findByRole("cell",{name:/Kontrola čerpadla/});
  expect(screen.queryByRole("button",{name:"Přehled plánu"})).toBeNull();
  fireEvent.change(screen.getByRole("combobox",{name:"Filtr zařízení"}),{target:{value:"d1"}});
  await waitFor(()=>expect(api).toHaveBeenCalledWith(expect.stringContaining("deviceId=d1"),{method:"GET"}));
  fireEvent.click(await screen.findByRole("button",{name:"Provést zítra"}));
  expect(vi.mocked(api).mock.calls.some(([p])=>p==="/tasks/t1/tomorrow")).toBe(false);
  const dialog=screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button",{name:"Naplánovat na zítra"}));
  await screen.findByText(/Kontrola byla přesunuta na/);
  expect(api).toHaveBeenCalledWith("/tasks/t1/tomorrow",{method:"POST",body:JSON.stringify({expectedDate:"2026-11-23"})});
});
