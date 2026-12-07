import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { api } from "../../shared/api/auth";
import { ExecutionDetail } from "./ExecutionDetail";
import { SubmitInspection } from "./SubmitInspection";
import { InspectionsPage } from "../inspections/InspectionsPage";
vi.mock("../../shared/api/auth", () => ({ api: vi.fn(), accountKey:()=>"" }));
const definition = {
  id: "v1",
  taskId: "t1",
  revision: 1,
  name: "Kontrola čerpadla",
  instructions: "Zkontrolujte těsnost spojů.",
  required: true,
  valueKind: "NONE",
  unit: null,
  scale: null,
  effectiveFromDate: "2026-11-18",
  enabled: true,
  scheduleKind: "ONCE",
  intervalUnit: null,
  intervalCount: null,
  anchorDate: "2026-11-18",
};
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
const initial = {
  id: "e1",
  plantId: "p1",
  taskGroupId: "g1",
  groupName: "Příjmová hala",
  performerId: "u1",
  assignmentId: "a1",
  businessDate: "2026-11-18",
  state: "DRAFT",
  version: 1,
  startedAt: "2026-11-18T12:00:00Z",
  serverTime: "2026-11-18T12:00:00Z",
  timeZone: "Europe/Prague",
  dayClosed: false,
  canEdit: true,
  summary,
  items: [
    {
      occurrenceId: "o1",
      taskId: "t1",
      deviceId: "d1",
      deviceName: "Čerpadlo",
      required: true,
      definition,
      result: null,
    },
  ],
} as const;
const plan = {
  plantId: "p1",
  date: "2026-11-18",
  today: "2026-11-18",
  serverTime: "2026-11-18T12:00:00Z",
  timeZone: "Europe/Prague",
  groups: [
    {
      id: "g1",
      name: "Příjmová hala",
      active: true,
      assignmentStatus: "ASSIGNED",
      performerId: "u1",
      performerName: "Operátor",
      executionId: "e1",
      version: 3,
      state: "READY",
      canStart: false,
      summary: { ...summary, remainingRequired: 0 },
      items: [],
    },
  ],
} as const;
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("loads persisted draft, saves INFO with comment, completes and reopens with successive versions", async () => {
  const saved = {
    ...initial,
    version: 2,
    summary: { ...summary, remainingRequired: 0, documented: 1, info: 1 },
    items: [
      {
        ...initial.items[0],
        result: {
          outcome: "INFO",
          comment: "Stroj odstaven",
          numericValue: null,
          readingId: null,
          observedAt: "2026-11-18T12:00:00Z",
        },
      },
    ],
  };
  vi.mocked(api).mockImplementation(async (path, init) => {
    if (path.endsWith("/results")) {
      expect(JSON.parse(String(init?.body))).toEqual({
        expectedVersion: 1,
        items: [
          {
            occurrenceId: "o1",
            outcome: "INFO",
            comment: "Stroj odstaven",
            numericValue: null,
          },
        ],
      });
      return saved;
    }
    if (path.endsWith("/complete"))
      return { ...saved, state: "READY", version: 3 };
    if (path.endsWith("/reopen")) return { ...saved, version: 4 };
    return initial;
  });
  render(<ExecutionDetail id="e1" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Vyplnit kontrolu" }),
  );
  fireEvent.click(screen.getByLabelText("Informace"));
  fireEvent.change(screen.getByLabelText("Komentář (povinný)"), {
    target: { value: "Stroj odstaven" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Dokončit okruh" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Znovu otevřít okruh" }),
  );
  await screen.findByRole("button", { name: "Upravit výsledek" });
  expect(api).toHaveBeenCalledWith("/executions/e1/complete", {
    method: "POST",
    body: JSON.stringify({ expectedVersion: 2 }),
  });
  expect(api).toHaveBeenCalledWith("/executions/e1/reopen", {
    method: "POST",
    body: JSON.stringify({ expectedVersion: 3 }),
  });
  expect(screen.getByText("Stroj odstaven")).toBeTruthy();
});
it("conflict preserves unsaved values and blocks competing actions during editing", async () => {
  vi.mocked(api).mockResolvedValue(initial);
  render(<ExecutionDetail id="e1" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Vyplnit kontrolu" }),
  );
  fireEvent.click(screen.getByLabelText("Mírná závada"));
  fireEvent.change(screen.getByLabelText("Komentář (povinný)"), {
    target: { value: "Neztratit poznámku" },
  });
  vi.mocked(api).mockRejectedValueOnce(new Error("Konflikt verze"));
  fireEvent.click(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  );
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Konflikt verze",
  );
  expect(screen.getByLabelText("Komentář (povinný)")).toHaveProperty(
    "value",
    "Neztratit poznámku",
  );
  expect(screen.queryByRole("button", { name: "Dokončit okruh" })).toBeNull();
});
it("retains submission key on a lost response and submits only explicitly selected own READY groups", async () => {
  vi.mocked(api)
    .mockRejectedValueOnce(new Error("Síťová chyba"))
    .mockResolvedValueOnce({
      id: "report1",
      submittedAt: "2026-11-18T14:00:00Z",
    });
  render(
    <SubmitInspection
      plan={structuredClone(plan) as never}
      actorId="u1"
      submitted={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Příjmová hala" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Definitivně odeslat inspekci" }),
  );
  await screen.findByRole("alert");
  fireEvent.click(
    screen.getByRole("button", { name: "Definitivně odeslat inspekci" }),
  );
  await screen.findByRole("status");
  const first = vi.mocked(api).mock.calls[0]!,
    second = vi.mocked(api).mock.calls[1]!;
  expect(first).toEqual(second);
  expect(JSON.parse(String(first[1]?.body))).toEqual({
    businessDate: "2026-11-18",
    executions: [{ id: "e1", expectedVersion: 3 }],
  });
  expect(
    (first[1]?.headers as Record<string, string>)["Idempotency-Key"],
  ).toBeTruthy();
});
it("closed draft is read-only and hours comment edits retain the authoritative reading", async () => {
  vi.mocked(api).mockResolvedValue({
    ...initial,
    dayClosed: true,
    canEdit: false,
  });
  const mounted = render(<ExecutionDetail id="e1" close={vi.fn()} />);
  await screen.findByText(/Provozní den je uzavřený/);
  expect(screen.queryByRole("button", { name: "Vyplnit kontrolu" })).toBeNull();
  mounted.unmount();
  const hours = {
    ...initial,
    items: [
      {
        ...initial.items[0],
        definition: { ...definition, valueKind: "HOURS", unit: "h", scale: 1 },
        result: {
          outcome: "OK",
          comment: null,
          numericValue: null,
          readingId: "r1",
          observedAt: "2026-11-18T12:00:00Z",
          reading: { id: "r1", valueHours: "15.5" },
        },
      },
    ],
  };
  vi.mocked(api).mockResolvedValue(hours);
  render(<ExecutionDetail id="e2" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Upravit výsledek" }),
  );
  expect(screen.getByLabelText("Stav motohodin (h)")).toHaveProperty(
    "readOnly",
    true,
  );
  fireEvent.change(screen.getByLabelText("Poznámka (nepovinná)"), {
    target: { value: "Nový komentář" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/executions/e1/results", {
      method: "PATCH",
      body: JSON.stringify({
        expectedVersion: 1,
        items: [
          {
            occurrenceId: "o1",
            outcome: "OK",
            comment: "Nový komentář",
            numericValue: null,
            readingId: "r1",
          },
        ],
      }),
    }),
  );
});
it("history requests server-side date filters and renders original snapshot separately from corrections", async () => {
  const report = {
    id: "i1",
    plantId: "p1",
    plantName: "BPS Vyškov",
    performerId: "u1",
    performerName: "Operátor",
    businessDate: "2026-11-18",
    submittedAt: "2026-11-19T12:00:00Z",
    late: true,
    visibleGroups: 1,
    summary: { ...summary, documented: 1, remainingRequired: 0 },
  };
  vi.mocked(api).mockImplementation(async (path) =>
    path.endsWith("/reviews") ? {canReview:false,items:[]} : path.startsWith("/inspections?")
      ? { page: 1, total: 1, items: [report] }
      : {
          ...report,
          timeZone: "Europe/Prague",
          groups: [initial],
          readingCorrections: [
            {
              readingId: "r1",
              original: {
                valueHours: "15.5",
                recordedAt: "2026-11-18T12:00:00Z",
              },
              effective: { valueHours: "16.0" },
              corrections: [
                {
                  id: "r2",
                  valueHours: "16.0",
                  recordedAt: "2026-11-19T12:00:00Z",
                  reason: "Oprava přepisu",
                },
              ],
            },
          ],
        },
  );
  render(<InspectionsPage plantId="p1" />);
  fireEvent.change(await screen.findByLabelText("Provozní den od"), {
    target: { value: "2026-11-18" },
  });
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(
      "/inspections?plantId=p1&page=1&fromDate=2026-11-18",
      { method: "GET" },
    ),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Detail inspekce" }),
  );
  expect(await screen.findByText(/– Kontrola čerpadla/)).toBeTruthy();
  expect(screen.getByText(/Aktuálně účinný odečet: 16.0 h/)).toBeTruthy();
  expect(screen.getByText(/Původní hodnota: 15.5 h/)).toBeTruthy();
  expect(screen.getByText("Zkontrolujte těsnost spojů.")).toBeTruthy();
});

it("history filters remain usable after a rejected request", async () => {
  vi.mocked(api)
    .mockRejectedValueOnce(new Error("Neplatný interval"))
    .mockResolvedValue({ page: 1, total: 0, items: [] });
  render(<InspectionsPage plantId="p1" />);
  await screen.findByRole("alert");
  expect(screen.getByLabelText("Provozní den od")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Provozní den od"), {
    target: { value: "2026-11-18" },
  });
  await screen.findByText("Pro zvolený filtr nejsou dostupné žádné inspekce.");
});

it("unfilled result has no default OK and clearing requires confirmation", async () => {
  vi.mocked(api).mockResolvedValue(initial);
  render(<ExecutionDetail id="e1" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Vyplnit kontrolu" }),
  );
  expect(screen.getByLabelText("Bez závady")).toHaveProperty("checked", false);
  expect(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  ).toHaveProperty("disabled", true);
  expect(screen.queryByRole("button", { name: "Zrušit úpravu" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Zavřít" }));
  fireEvent.click(screen.getByRole("button", { name: "Zahodit změny a zavřít" }));
  cleanup();
  const filled = {
    ...initial,
    items: [
      {
        ...initial.items[0],
        result: {
          outcome: "INFO",
          comment: "Stopped",
          numericValue: null,
          readingId: null,
          observedAt: "2026-11-18T12:00:00Z",
        },
      },
    ],
  };
  vi.mocked(api).mockResolvedValue(filled);
  render(<ExecutionDetail id="e1" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Upravit výsledek" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Vymazat uložený koncept" }),
  );
  expect(api).not.toHaveBeenCalledWith(
    "/executions/e1/results",
    expect.anything(),
  );
  vi.mocked(api).mockResolvedValue({ ...initial, version: 2 });
  fireEvent.click(
    screen.getByRole("button", { name: "Potvrdit vymazání výsledku" }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/executions/e1/results", {
      method: "PATCH",
      body: JSON.stringify({
        expectedVersion: 1,
        items: [
          {
            occurrenceId: "o1",
            outcome: null,
            comment: null,
            numericValue: null,
          },
        ],
      }),
    }),
  );
});

it("cleared hours reuse the retained authoritative reading without creating a replacement measurement", async () => {
  const held = {
    ...initial,
    items: [
      {
        ...initial.items[0],
        definition: { ...definition, valueKind: "HOURS", unit: "h", scale: 1 },
        result: {
          outcome: null,
          comment: null,
          numericValue: null,
          readingId: null,
          observedAt: null,
          retainedReading: { id: "r1", valueHours: "15.5" },
        },
      },
    ],
  };
  vi.mocked(api).mockResolvedValue(held);
  render(<ExecutionDetail id="e1" close={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Vyplnit kontrolu" }),
  );
  fireEvent.click(screen.getByRole("radio", { name: "Bez závady" }));
  expect(screen.getByLabelText("Stav motohodin (h)")).toHaveProperty(
    "readOnly",
    true,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Uložit koncept výsledku" }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/executions/e1/results", {
      method: "PATCH",
      body: JSON.stringify({
        expectedVersion: 1,
        items: [
          {
            occurrenceId: "o1",
            outcome: "OK",
            comment: null,
            numericValue: null,
            readingId: "r1",
          },
        ],
      }),
    }),
  );
});
it("opening a historical task never offers a writable result form", async () => {
  vi.mocked(api).mockResolvedValue({
    ...initial,
    state: "SUBMITTED",
    canEdit: false,
  });
  const close = vi.fn();
  render(
    <ExecutionDetail
      id="e1"
      initialTaskId={initial.items[0]!.taskId}
      close={close}
    />,
  );
  await screen.findByText(initial.items[0]!.definition.instructions);
  expect(screen.queryByRole("radio")).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Uložit koncept výsledku" }),
  ).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Zavřít" }));
  expect(close).toHaveBeenCalledOnce();
});
it("closing the result form asks before discarding an unsaved comment", async () => {
  vi.mocked(api).mockResolvedValue(initial);
  const close = vi.fn();
  render(
    <ExecutionDetail
      id="e1"
      initialTaskId={initial.items[0]!.taskId}
      close={close}
    />,
  );
  fireEvent.click(await screen.findByRole("radio", { name: "Informace" }));
  fireEvent.change(screen.getByLabelText("Komentář (povinný)"), {
    target: { value: "Rozepsaná poznámka" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Zavřít" }));
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Pokračovat v úpravě" }));
  expect(screen.getByLabelText("Komentář (povinný)")).toHaveProperty(
    "value",
    "Rozepsaná poznámka",
  );
});

it.each(["NUMBER", "HOURS"])("INFO on a %s control requires comment but no measurement", async(valueKind)=>{
 const item={...initial.items[0],definition:{...definition,valueKind,unit:valueKind==="HOURS"?"h":"bar",scale:1}};
 vi.mocked(api).mockResolvedValue({...initial,items:[item]});
 render(<ExecutionDetail id="e1" close={vi.fn()}/>);
 fireEvent.click(await screen.findByRole("button",{name:"Vyplnit kontrolu"}));
 fireEvent.click(screen.getByRole("radio",{name:"Informace"}));
 expect(screen.queryByLabelText("Stav motohodin (h)")).toBeNull();
 expect(screen.queryByLabelText(/Naměřená hodnota/)).toBeNull();
 expect(screen.getByLabelText("Komentář (povinný)")).toHaveProperty("required",true);
 fireEvent.change(screen.getByLabelText("Komentář (povinný)"),{target:{value:"Zařízení je odstavené"}});
 fireEvent.click(screen.getByRole("button",{name:"Uložit koncept výsledku"}));
 await waitFor(()=>expect(api).toHaveBeenCalledWith("/executions/e1/results",{method:"PATCH",body:JSON.stringify({expectedVersion:1,items:[{occurrenceId:"o1",outcome:"INFO",comment:"Zařízení je odstavené",numericValue:null}]})}));
});
