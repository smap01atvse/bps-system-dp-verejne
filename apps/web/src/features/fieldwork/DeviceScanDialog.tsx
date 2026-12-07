import { useEffect, useRef, useState } from "react";
import {
  getDailyPlan,
  listDevices,
  startGroupExecution,
  verifyDeviceQr,
} from "../../shared/api/api-client";
import { Modal, ErrorMessage } from "../../shared/components/ui";
import { QrScanner } from "./QrScanner";
type Group = Awaited<ReturnType<typeof getDailyPlan>>["groups"][number];
export type ScanTarget = { groupId: string; deviceId: string };
type Match = {
  group: Group;
  deviceId: string;
  deviceName: string;
  code: string;
};
export function DeviceScanDialog({
  plantId,
  actorId,
  groups,
  target,
  close,
  verified,
}: {
  plantId: string;
  actorId: string;
  groups: Group[];
  target?: ScanTarget;
  close: () => void;
  verified: (target: ScanTarget) => void;
}) {
  const [matches, setMatches] = useState<Match[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const inFlight = useRef(false),
    started = useRef(new Map<string, string>());
  const ownGroups = groups.filter(
    (g) => g.performerId === actorId && (g.canStart || g.state === "DRAFT"),
  );
  const initialGroup = target
    ? ownGroups.find((g) => g.id === target.groupId)
    : undefined;
  const initialItem = initialGroup?.items.find(
    (i) => i.deviceId === target?.deviceId,
  );
  async function accept(match: Match) {
    if (inFlight.current || !alive.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      // A retry after uncertain QR verification reuses the already started execution.
      const executionId =
        match.group.executionId ??
        started.current.get(match.group.id) ??
        (await startGroupExecution(match.group.id, {})).id;
      started.current.set(match.group.id, executionId);
      await verifyDeviceQr(executionId, {
        deviceId: match.deviceId,
        code: match.code,
      });
      if (alive.current)
        verified({ groupId: match.group.id, deviceId: match.deviceId });
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function scan(code: string) {
    if (target) {
      if (!initialGroup || !initialItem)
        throw new Error(
          "Zařízení nemá vlastní otevřený výkon. Obnovte denní plán.",
        );
      await accept({
        group: initialGroup,
        deviceId: target.deviceId,
        deviceName: initialItem.deviceName,
        code,
      });
      return;
    }
    const devices = await listDevices({ plantId });
    if (!alive.current) return;
    const device = devices.find(
      (d) =>
        d.qrCode === code ||
        d.qrIdentifier.toLowerCase() === code.toLowerCase(),
    );
    const candidates = device
      ? ownGroups
          .filter((g) => g.items.some((i) => i.deviceId === device.id))
          .map((group) => ({
            group,
            deviceId: device.id,
            deviceName: group.items.find((i) => i.deviceId === device.id)!
              .deviceName,
            code,
          }))
      : [];
    if (!candidates.length)
      throw new Error("QR neodpovídá zařízení ve vašich dnešních kontrolách.");
    if (candidates.length === 1) await accept(candidates[0]!);
    else setMatches(candidates);
  }
  return (
    <Modal
      title={matches.length ? "Vybrat kontrolní okruh" : "Skenovat QR kód"}
      className="qr-dialog"
      close={close}
      closeDisabled={busy}
    >
      {matches.length ? (
        <section className="scan-group-choice">
          <p>{matches[0]!.deviceName}</p>
          <p>
            Zařízení je ve více vašich okruzích. Vyberte, který chcete otevřít.
          </p>
          <ErrorMessage message={error} />
          {matches.map((m) => (
            <button
              key={m.group.id}
              disabled={busy}
              onClick={() =>
                void accept(m).catch((e) =>
                  setError(
                    e instanceof Error ? e.message : "QR se nepodařilo ověřit.",
                  ),
                )
              }
            >
              {m.group.name}
            </button>
          ))}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setMatches([]);
              setError("");
            }}
          >
            Skenovat jiný kód
          </button>
        </section>
      ) : (
        <QrScanner name={initialItem?.deviceName} scanCode={scan} />
      )}
    </Modal>
  );
}
