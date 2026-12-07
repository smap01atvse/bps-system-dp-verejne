import { accountKey } from "../../shared/api/auth";
import { removeLocal } from "../fieldwork/local-store";
import { QrScanner } from "../fieldwork/QrScanner";
import { DeviceResources } from "../fieldwork/DeviceResources";
import { hasPending } from "../fieldwork/outbox";
import { getDeviceVerifications } from "../../shared/api/api-client";
import { useEffect, useState } from "react";
import {
  completeExecution,
  getExecution,
  reopenExecution,
} from "../../shared/api/api-client";
import { Modal, ErrorMessage, Icon } from "../../shared/components/ui";
import { OutcomeBadge } from "../../shared/components/OutcomeBadge";
import { ResultForm } from "./ResultForm";
import { InlineTaskHistory } from "../tasks/TaskHistory";
type Execution = Awaited<ReturnType<typeof getExecution>>;
export function ExecutionDetail({
  id,
  close,
  changed = () => {},
  initialTaskId,
}: {
  id: string;
  close: () => void;
  changed?: () => void;
  initialTaskId?: string;
}) {
  const [data, setData] = useState<Execution>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [editing, setEditing] = useState<string | undefined>(initialTaskId),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true;
    void getExecution(id)
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      });
    return () => {
      alive = false;
    };
  }, [id, refresh]);
  const [verified, setVerified] = useState<string[]>([]);
  useEffect(() => {
    if (data?.qrRequired && data.canEdit)
      void getDeviceVerifications(id)
        .then((v) => setVerified(v.deviceIds))
        .catch(() => setVerified([]));
  }, [id, data?.qrRequired, data?.canEdit]);
  useEffect(() => {
    const refresh = () => setRefresh((v) => v + 1);
    window.addEventListener("bps-synced", refresh);
    return () => window.removeEventListener("bps-synced", refresh);
  }, []);
  async function transition(reopen: boolean) {
    if (await hasPending()) {
      setError("Nejprve vyřešte místní frontu.");
      return;
    }
    if (!data) return;
    setBusy(true);
    setError("");
    try {
      setData(
        await (reopen ? reopenExecution : completeExecution)(id, {
          expectedVersion: data.version,
        }),
      );
      changed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operace se nezdařila.");
    } finally {
      setBusy(false);
    }
  }
  const [formBusy, setFormBusy] = useState(false);
  const [discard, setDiscard] = useState(false);
  const canEdit = data?.canEdit && !data.dayClosed;
  const editingItem =
    canEdit && data?.state === "DRAFT"
      ? data.items.find((i) => i.taskId === editing)
      : undefined;
  const isEditing = !!editingItem;
  if (
    data &&
    editingItem &&
    data.qrRequired &&
    !verified.includes(editingItem.deviceId)
  )
    return (
      <Modal
        title="Skenovat QR kód"
        className="qr-dialog"
        close={() => {
          setEditing(undefined);
          if (initialTaskId) close();
        }}
      >
        <QrScanner
          executionId={id}
          deviceId={editingItem.deviceId}
          name={editingItem.deviceName}
          verified={setVerified}
        />
      </Modal>
    );
  return (
    <Modal
      title={
        data?.items.find(
          (i) => i.taskId === (editingItem?.taskId ?? initialTaskId),
        )?.definition.name ??
        data?.groupName ??
        "Kontrolní okruh"
      }
      wide={!isEditing && !initialTaskId}
      className={
        isEditing
          ? `result-dialog ${data?.qrRequired ? "media-dialog" : ""}`
          : undefined
      }
      closeDisabled={busy || formBusy}
      close={() => {
        if (busy || formBusy) return;
        if (isEditing) setDiscard(true);
        else close();
      }}
    >
      {discard && (
        <section
          className="notice"
          role="alertdialog"
          aria-label="Zahodit rozepsané změny"
        >
          <p>
            Opravdu zavřít formulář? Rozepsaný formulář bude zahozen. Již
            potvrzené výsledky a neodeslaná operace v místní frontě zůstanou
            zachovány.
          </p>
          <div className="form-actions">
            <button className="secondary" onClick={() => setDiscard(false)}>
              Pokračovat v úpravě
            </button>
            <button
              onClick={() => {
                const account = accountKey();
                if (account && data && editingItem)
                  void removeLocal(
                    account,
                    `form:${data.id}:${editingItem.occurrenceId}:${data.version}`,
                  )
                    .then(close)
                    .catch(() =>
                      setError("Místní formulář se nepodařilo odstranit."),
                    );
                else close();
              }}
            >
              Zahodit změny a zavřít
            </button>
          </div>
        </section>
      )}
      <ErrorMessage message={error} />
      {error && (
        <button
          className="secondary"
          disabled={busy || isEditing}
          onClick={() => {
            setError("");
            setRefresh((v) => v + 1);
          }}
        >
          Načíst aktuální serverový stav
        </button>
      )}
      {data ? (
        <>
          <p className="execution-meta">
            Provozní den{" "}
            {data.qrRequired
              ? new Date(`${data.businessDate}T00:00:00Z`).toLocaleDateString(
                  "cs-CZ",
                  { timeZone: "UTC" },
                )
              : `${data.businessDate} (${data.timeZone})`}{" "}
            ·{" "}
            {data.state === "DRAFT"
              ? "Rozpracováno"
              : data.state === "READY"
                ? "Dokončeno — připraveno k odeslání"
                : "Odesláno"}
          </p>
          {data.dayClosed && (
            <p className="notice">
              Provozní den je uzavřený. Nové výsledky nelze doplňovat. Dříve
              dokončený okruh lze odeslat z denního plánu.
            </p>
          )}
          <div className="plan-summary execution-summary" hidden={isEditing}>
            <div>
              <strong>{data.summary.remainingRequired}</strong>
              <span>Zbývá povinných z {data.summary.required}</span>
            </div>
            <div>
              <strong>{data.summary.documented}</strong>
              <span>Dokumentováno</span>
            </div>
            <div>
              <strong>{data.summary.physicallyPerformed}</strong>
              <span>Fyzicky provedeno · INFO {data.summary.info}</span>
            </div>
          </div>
          {data.items
            .filter((item) =>
              isEditing
                ? item.taskId === editing
                : !initialTaskId || item.taskId === initialTaskId,
            )
            .map((item) => (
              <article
                className={`execution-card ${isEditing ? "editing-result" : ""}`}
                key={item.occurrenceId}
              >
                <div className="result-heading" hidden={isEditing}>
                  <div>
                    <h3>{item.definition.name}</h3>
                    <p>
                      {item.deviceName} · verze {item.definition.revision} ·{" "}
                      {item.required ? "Povinná" : "Nepovinná"}
                    </p>
                  </div>
                  <OutcomeBadge outcome={item.result?.outcome} />
                </div>
                {isEditing && (
                  <h3 className="information-heading">Informace</h3>
                )}
                {isEditing && data.qrRequired ? (
                  item.definition.instructions && (
                    <details className="control-instructions">
                      <summary>Pokyny ke kontrole</summary>
                      <p>{item.definition.instructions}</p>
                    </details>
                  )
                ) : (
                  <p className="instructions">
                    {item.definition.instructions || "Bez dalších pokynů."}
                  </p>
                )}
                {editingItem?.taskId === item.taskId ? (
                  <ResultForm
                    execution={data}
                    onBusyChange={setFormBusy}
                    item={item}
                    history={
                      <InlineTaskHistory
                        taskId={item.taskId}
                        defaultOpen={data.qrRequired}
                      />
                    }
                    saved={(updated) => {
                      setData(updated);
                      setEditing(undefined);
                      changed();
                      if (initialTaskId) close();
                    }}
                  />
                ) : (
                  <>
                    {item.result?.comment && (
                      <p className="result-comment">{item.result.comment}</p>
                    )}
                    {(item.result?.reading ||
                      item.result?.numericValue != null) && (
                      <p>
                        Hodnota:{" "}
                        <strong>
                          {item.result.reading?.valueHours ??
                            item.result.numericValue}{" "}
                          {item.definition.unit}
                        </strong>
                      </p>
                    )}
                    {canEdit && data.state === "DRAFT" && (
                      <div className="form-actions">
                        <button
                          className="secondary"
                          disabled={busy || isEditing}
                          onClick={() => setEditing(item.taskId)}
                        >
                          <Icon name="edit" />
                          {item.result?.outcome
                            ? "Upravit výsledek"
                            : "Vyplnit kontrolu"}
                        </button>
                      </div>
                    )}
                  </>
                )}
                {data.qrRequired &&
                  !isEditing &&
                  (!canEdit || verified.includes(item.deviceId)) && (
                    <DeviceResources
                      deviceId={item.deviceId}
                      occurrenceId={item.occurrenceId ?? undefined}
                      canAttach={
                        !!canEdit &&
                        data.state === "DRAFT" &&
                        verified.includes(item.deviceId)
                      }
                    />
                  )}
              </article>
            ))}
          <div className="form-actions" hidden={isEditing}>
            {isEditing && (
              <p className="hint">
                Nejprve uložte nebo zrušte otevřenou úpravu.
              </p>
            )}
            {canEdit && (
              <button
                disabled={
                  busy ||
                  isEditing ||
                  (data.state === "DRAFT" &&
                    (data.summary.remainingRequired > 0 ||
                      data.summary.documented === 0))
                }
                onClick={() => void transition(data.state === "READY")}
              >
                {busy
                  ? "Ukládám…"
                  : data.state === "READY"
                    ? "Znovu otevřít okruh"
                    : "Dokončit okruh"}
              </button>
            )}
          </div>
        </>
      ) : (
        !error && <p role="status">Načítám výkon…</p>
      )}
    </Modal>
  );
}
