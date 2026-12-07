import { Pagination } from "../../shared/components/Pagination";
import { useEffect, useState } from "react";
import { listDevices, listDeviceReadings } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { Field } from "../../shared/components/ui";
import { ReadingForm } from "./ReadingForm";
type Page = Awaited<ReturnType<typeof listDeviceReadings>>;
type Reading = Page["items"][number]["effective"];
const time = (v: string, timeZone: string) =>
  new Date(v).toLocaleString("cs-CZ", { timeZone });
export function ReadingsPage({
  plantId,
  canCorrect,
  timeZone,
}: {
  plantId: string;
  canCorrect: boolean;
  timeZone: string;
}) {
  const [devices, setDevices] = useState<
    Awaited<ReturnType<typeof listDevices>>
  >([]);
  const [deviceId, setDeviceId] = useState("");
  const [data, setData] = useState<Page>();
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [deviceError, setDeviceError] = useState("");
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<{ target?: Reading }>();
  useEffect(() => {
    let alive = true;
    setDeviceError("");
    if (!plantId) return;
    void listDevices({ plantId })
      .then((d) => {
        if (alive) {
          setDevices(d);
          setDeviceId((id) =>
            d.some((x) => x.id === id) ? id : (d[0]?.id ?? ""),
          );
        }
      })
      .catch((e) => {
        if (alive)
          setDeviceError(e instanceof Error ? e.message : "Chyba připojení.");
      });
    return () => {
      alive = false;
    };
  }, [plantId, refresh]);
  useEffect(() => {
    let alive = true;
    setError("");
    setData(undefined);
    setBusy(true);
    if (!deviceId) {
      setBusy(false);
      return;
    }
    void listDeviceReadings(deviceId, { page })
      .then((p) => {
        if (alive) setData(p);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [deviceId, page, refresh]);
  const reload = () => setRefresh((v) => v + 1);
  return (
    <>
      <PagePanel
        title="Ruční odečty motohodin"
        busy={busy}
        error={error || deviceError}
        reload={reload}
        actions={
          <button
            disabled={
              !deviceId || !devices.find((d) => d.id === deviceId)?.active
            }
            onClick={() => setEditor({})}
          >
            Nový odečet
          </button>
        }
      >
        <details className="hint"><summary>Kdy použít samostatný odečet?</summary><p>Motohodiny zadané v kontrole se uloží i do této evidence. Stejný odečet nezadávejte znovu. Nový odečet zde slouží pro měření mimo kontrolu.</p></details>
        <p className="hint">Časy jsou uvedeny v časové zóně BPS: {timeZone}.</p>
        <Field label="Zařízení pro odečty">
          <select
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value);
              setPage(1);
              setEditor(undefined);
            }}
          >
            <option value="">Vyberte zařízení</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {d.active ? "" : " (neaktivní)"}
              </option>
            ))}
          </select>
        </Field>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Čas měření</th>
                <th>Původní hodnota</th>
                <th>Účinná hodnota</th>
                <th>Historie / akce</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((item) => (
                <tr key={item.original.id}>
                  <td>{time(item.original.observedAt, timeZone)}</td>
                  <td>{item.original.valueHours} h</td>
                  <td>
                    {item.effective.valueHours} h
                    {item.effective.decreaseAllowed && (
                      <small> · Odůvodněná výjimka</small>
                    )}
                  </td>
                  <td>
                    {item.corrections.length > 0 && (
                      <details>
                        <summary>Opravy ({item.corrections.length})</summary>
                        {item.corrections.map((c) => (
                          <p key={c.id}>
                            {c.valueHours} h · {time(c.recordedAt, timeZone)} · {c.reason}
                          </p>
                        ))}
                      </details>
                    )}
                    {item.original.reason && <p>{item.original.reason}</p>}
                    {canCorrect && (
                      <button
                        className="text-button"
                        onClick={() => setEditor({ target: item.effective })}
                      >
                        Opravit odečet
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data?.items.length && (
          <p className="empty">
            {deviceId ? "Žádné odečty." : "Vyberte zařízení."}
          </p>
        )}
        {data && (
          <Pagination page={page} total={data.total} busy={busy} onPage={setPage} />
        )}
      </PagePanel>
      {editor && (
        <ReadingForm
          deviceId={deviceId}
          target={editor.target}
          canCorrect={canCorrect}
          close={() => setEditor(undefined)}
          saved={() => {
            setEditor(undefined);
            reload();
          }}
        />
      )}
    </>
  );
}
