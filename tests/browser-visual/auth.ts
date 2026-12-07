import { reportingApi } from "./reporting-api";
import { serviceApi } from "./service-api";
import referenceUrl from "./fixtures/reference-device.jpg?url";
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
  qrRequired: new URLSearchParams(location.search).has("i2"),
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
  const reporting=await reportingApi(path,init);if(reporting.handled)return reporting.data;
  const service=await serviceApi(path,init);if(service.handled)return service.data;
  if (new URLSearchParams(location.search).get("gallery") === "1")
    return galleryApi(path, init);
  if (new URLSearchParams(location.search).has("late")) {
    const requested = new URL(path, "http://fixture.invalid").searchParams.get("date");
    if (path.startsWith("/plants/p1/plan") && requested) return {
      plantId:"p1",date:requested,today:data.businessDate,timeZone:plant.timeZone,serverTime:data.serverTime,
      groups: sessionStorage.getItem("fixture-late-submitted") ? [] : [{
        id:"g-old",name:"Včera dokončená hala",performerId:"u1",performerName:"Testovací operátor",
        executionId:"e-old",version:3,state:"READY",canStart:false,active:true,assignmentStatus:"ASSIGNED",
        summary:{...summary,remainingRequired:0,documented:1},items:[],
      }],
    };
    if (path==="/plants/p1/inspections" && init.method==="POST") {
      const body=JSON.parse(String(init.body));
      if(body.businessDate!=="2026-11-18" || body.executions[0]?.id!=="e-old")throw new Error("Wrong historical submission");
      sessionStorage.setItem("fixture-late-submitted",JSON.stringify(body));
      return {id:"i-late",submittedAt:data.serverTime};
    }
  }
  if (path.endsWith("/device-verifications")) {
    if (init.method === "POST") {
      const body = JSON.parse(String(init.body));
      if (body.code !== "VYS00001" || body.deviceId !== "d1")
        throw new Error("QR neodpovídá zařízení.");
      sessionStorage.setItem("fixture-qr", "1");
    }
    return { deviceIds: sessionStorage.getItem("fixture-qr") ? ["d1"] : [] };
  }
  if (path === "/devices/d1/files") {
    const body = JSON.parse(String(init.body));
    if (sessionStorage.getItem("fixture-photo-failure"))
      throw new Error("Fotografii se nepodařilo uložit.");
    const photos = JSON.parse(sessionStorage.getItem("fixture-photos") ?? "[]");
    if (!photos.some((p: { id: string }) => p.id === body.id))
      photos.push({ ...body, kind: "CONTROL" });
    sessionStorage.setItem("fixture-photos", JSON.stringify(photos));
    sessionStorage.setItem("fixture-photo-saved", "1");
    sessionStorage.setItem(
      "fixture-save-order",
      JSON.stringify([
        ...JSON.parse(sessionStorage.getItem("fixture-save-order") ?? "[]"),
        "photo",
      ]),
    );
    return { ...body, kind: "CONTROL" };
  }
  if (path === "/field-files/reference-1") {
    const bytes = new Uint8Array(
      await (await fetch(referenceUrl)).arrayBuffer(),
    );
    return {
      title: "Syntetický referenční snímek",
      mime: "image/jpeg",
      base64: btoa(String.fromCharCode(...bytes)),
    };
  }
  if (path.startsWith("/field-files/"))
    return JSON.parse(sessionStorage.getItem("fixture-photos") ?? "[]").find(
      (p: { id: string }) => p.id === path.split("/").at(-1),
    );
  if (path.startsWith("/devices/d1/resources"))
    return {
      files: [
        ...(new URLSearchParams(location.search).has("photos")
          ? [
              {
                id: "reference-1",
                title: "Syntetický referenční snímek",
                kind: "REFERENCE",
              },
            ]
          : []),
        ...JSON.parse(sessionStorage.getItem("fixture-photos") ?? "[]"),
      ],
      documents: [
        {
          id: "doc",
          title: "Návod zařízení",
          url: "https://docs.example.invalid/manual.pdf",
        },
      ],
    };
  if (
    path.endsWith("/results") &&
    sessionStorage.getItem("fixture-network-failure")
  )
    throw new TypeError("offline");
  if (path === "/plants") return [plant];
  if (path.startsWith("/devices?"))
    return [
      {
        id: "d1",
        plantId: "p1",
        code: "HUN",
        name: "HUNNING",
        qrCode: "VYS00001",
        qrIdentifier: "00000000-0000-4000-8000-000000000001",
        active: true,
        version: 1,
        locationId: null,
      },
      {
        id: "d-other",
        plantId: "p1",
        code: "OTHER",
        name: "Nepřiřazené zařízení",
        qrCode: "VYS00999",
        qrIdentifier: "00000000-0000-4000-8000-000000000099",
        active: true,
        version: 1,
        locationId: null,
      },
    ];
  if (path.startsWith("/tasks/t1/results?"))
    return {
      page: 1,
      total: 2,
      timeZone: plant.timeZone,
      items: [
        {
          id: "history-1",
          name: definition.name,
          outcome: "OK",
          comment: "Vyčerpáno",
          value: null,
          unit: null,
          observedAt: "2026-11-18T07:04:00Z",
        },
        {
          id: "history-2",
          name: definition.name,
          outcome: "OK",
          comment: "Vyčerpáno",
          value: null,
          unit: null,
          observedAt: "2026-11-17T07:04:00Z",
        },
      ],
    };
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
          qrRequired: data.qrRequired,
          verifiedDeviceIds: sessionStorage.getItem("fixture-qr") ? ["d1"] : [],
          summary: data.summary,
          items: data.items,
        },
      ],
    };
  if (path === "/plants/p1/inspections" && init.method === "POST") {
    const body = JSON.parse(String(init.body));
    if (data.state !== "READY" || body.executions[0]?.expectedVersion !== data.version) throw new Error("Fixture submission conflict");
    sessionStorage.setItem("fixture-current-submitted", JSON.stringify(body));
    data.state = "SUBMITTED";
    return {id:"i1"};
  }
  if (path === "/executions/e1") return structuredClone(data);
  if (path.endsWith("/results")) {
    sessionStorage.setItem(
      "fixture-save-order",
      JSON.stringify([
        ...JSON.parse(sessionStorage.getItem("fixture-save-order") ?? "[]"),
        "result",
      ]),
    );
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

export const accountKey = () =>
  new URLSearchParams(location.search).has("i2") ? "fixture/account" : "";
