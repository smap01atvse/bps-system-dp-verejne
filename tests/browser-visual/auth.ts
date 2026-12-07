import { galleryApi } from "./gallery-api";
// Imported ONLY by this separate visual-test Vite configuration. Never a production auth switch.
export const plant = {
  id: "p1",
  name: "EFG Vyškov BPS",
  code: "VYS",
  active: true,
  version: 1,
  timeZone: "Europe/Prague",
};
const definition = {
  id: "v1",
  taskId: "t1",
  revision: 1,
  name: "HUNNING – Kontrola hladiny jímky na konci šneku",
  instructions:
    "Zkontrolujte hladinu jímky, těsnost spojů a případnou závadu popište v komentáři.",
  required: true,
  valueKind: "NONE",
  unit: null,
  scale: null,
  effectiveFromDate: "2026-11-19",
  enabled: true,
  scheduleKind: "RECURRING",
  intervalUnit: "DAY",
  intervalCount: 1,
  anchorDate: "2026-11-19",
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
const data = {
  id: "e1",
  plantId: "p1",
  taskGroupId: "g1",
  groupName: "Příjmová hala Vyškov",
  performerId: "u1",
  assignmentId: "a1",
  businessDate: "2026-11-19",
  state: "DRAFT",
  version: 1,
  startedAt: "2026-11-19T08:00:00Z",
  serverTime: "2026-11-19T08:00:00Z",
  timeZone: plant.timeZone,
  dayClosed: false,
  canEdit: true,
  summary,
  items: [
    {
      occurrenceId: "o1",
      taskId: "t1",
      deviceId: "d1",
      deviceName: "HUNNING",
      required: true,
      definition,
      result: null as null | {
        outcome: string | null;
        comment: string | null;
        numericValue: null;
        readingId: null;
        observedAt: string;
      },
    },
  ],
};
export async function api(path: string, init: RequestInit = {}) {
  if (new URLSearchParams(location.search).get("gallery") === "1") return galleryApi(path, init);
  if (path === "/plants") return [plant];
  if (path.startsWith("/tasks?"))
    return {
      items: [
        {
          id: "t1",
          groupName: data.groupName,
          deviceName: "HUNNING",
          currentVersion: definition,
          lastResult: null,
          latestVersion: definition,
        },
      ],
      page: 1,
      total: 1,
      today: data.businessDate,
      timeZone: plant.timeZone,
    };

  if (path.startsWith("/plants/p1/plan"))
    return {
      plantId: "p1",
      date: "2026-11-19",
      today: "2026-11-19",
      timeZone: plant.timeZone,
      serverTime: data.serverTime,
      groups: [
        {
          id: "g1",
          name: data.groupName,
          active: true,
          assignmentStatus: "ASSIGNED",
          performerName: "Testovací operátor",
          performerId: "u1",
          executionId: "e1",
          version: data.version,
          state: data.state,
          canStart: false,
          summary: data.summary,
          items: data.items,
        },
      ],
    };
  if (path === "/executions/e1") return structuredClone(data);
  if (path.endsWith("/results")) {
    const body = JSON.parse(String(init.body));
    const i = body.items[0];
    data.items[0]!.result = {
      ...i,
      readingId: null,
      observedAt: data.serverTime,
    };
    data.version++;
    data.summary = {
      ...summary,
      documented: i.outcome ? 1 : 0,
      remainingRequired: i.outcome ? 0 : 1,
      physicallyPerformed: i.outcome && i.outcome !== "INFO" ? 1 : 0,
      minor: i.outcome === "MINOR" ? 1 : 0,
      info: i.outcome === "INFO" ? 1 : 0,
    };
    return structuredClone(data);
  }
  if (path.endsWith("/complete") || path.endsWith("/reopen")) {
    data.state = path.endsWith("/complete") ? "READY" : "DRAFT";
    data.version++;
    return structuredClone(data);
  }
  const report = {
    id: "i1",
    plantId: "p1",
    plantName: plant.name,
    performerId: "u1",
    performerName: "Testovací operátor",
    timeZone: plant.timeZone,
    businessDate: "2026-11-19",
    submittedAt: "2026-11-19T09:00:00Z",
    late: false,
    visibleGroups: 1,
    summary: {
      ...summary,
      remainingRequired: 0,
      documented: 1,
      physicallyPerformed: 1,
      minor: 1,
    },
  };
  if (path.startsWith("/inspections?"))
    return { page: 1, total: 1, items: [report] };
  if (path === "/inspections/i1")
    return {
      ...report,
      groups: [
        {
          ...data,
          state: "SUBMITTED",
          canEdit: false,
          items: data.items.map((i) => ({
            ...i,
            result: {
              outcome: "MINOR",
              comment: "Drobné prosakování spoje",
              numericValue: null,
              readingId: null,
            },
          })),
        },
      ],
      readingCorrections: [],
    };
  return [];
}
export async function logout() {}
