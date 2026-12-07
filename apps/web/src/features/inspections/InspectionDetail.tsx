import { DeviceResources } from "../fieldwork/DeviceResources";
import { useEffect, useState } from "react";
import { getInspection } from "../../shared/api/api-client";
import { Modal, ErrorMessage } from "../../shared/components/ui";
import { OutcomeBadge } from "../../shared/components/OutcomeBadge";
export function InspectionDetail({
  id,
  close,
}: {
  id: string;
  close: () => void;
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof getInspection>>>(),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    void getInspection(id)
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Načtení se nezdařilo.");
      });
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <Modal title="Detail odeslané inspekce" wide close={close}>
      <ErrorMessage message={error} />
      {data ? (
        <>
          <div className="report-banner">
            <div>
              <h3>Inspekce byla odeslána</h3>
              <p>
                {data.plantName} · {data.performerName}
              </p>
              <p>
                Provozní den {data.businessDate} · Odesláno{" "}
                {new Date(data.submittedAt).toLocaleString("cs-CZ", {
                  timeZone: data.timeZone,
                })}{" "}
                ({data.timeZone})
              </p>
              {data.late && (
                <strong>Pozdní odeslání dříve dokončených okruhů</strong>
              )}
            </div>
            <div>
              <strong>{data.summary.documented}</strong>
              <p>Dokumentováno</p>
              <p>
                Fyzicky provedeno {data.summary.physicallyPerformed} · INFO{" "}
                {data.summary.info}
              </p>
            </div>
          </div>
          <p className="hint">
            Zobrazeny jsou pouze okruhy, ke kterým máte aktuální oprávnění.
            Původní výsledky a názvy jsou neměnné.
          </p>
          {data.groups.map((g) => (
            <section className="report-group" key={g.id}>
              <h3>{g.groupName}</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Kontrola a pokyny</th>
                      <th>Stav</th>
                      <th>Původní hodnota</th>
                      <th>Komentář</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.items.map((item) => (
                      <tr key={item.occurrenceId}>
                        <td>
                          <strong>{item.definition.name}</strong>
                          <p>
                            {item.deviceName} · verze {item.definition.revision}{" "}
                            · {item.required ? "Povinná" : "Nepovinná"}
                          </p>
                          <p className="instructions">
                            {item.definition.instructions}
                          </p>
                        </td>
                        <td>
                          <OutcomeBadge outcome={item.result?.outcome} />
                        </td>
                        <td>
                          {item.result?.reading?.valueHours ??
                            item.result?.numericValue ??
                            "—"}{" "}
                          {item.result?.outcome !== "INFO"
                            ? item.definition.unit
                            : ""}
                        </td>
                        <td className="instructions">
                          {item.result?.comment ?? "—"}
                          {g.qrRequired&&item.occurrenceId&&<DeviceResources deviceId={item.deviceId} occurrenceId={item.occurrenceId}/>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          {data.readingCorrections.length > 0 && (
            <section className="reading-history">
              <h3>Odečty a jejich pozdější opravy</h3>
              <p>Oprava nepřepisuje hodnotu uvedenou v původním výsledku.</p>
              {data.readingCorrections.map((r) => (
                <article key={r.readingId}>
                  <p>
                    Původní vazba: {r.original.valueHours} h ·{" "}
                    {new Date(r.original.recordedAt).toLocaleString("cs-CZ", {
                      timeZone: data.timeZone,
                    })}
                  </p>
                  {r.corrections.length ? (
                    <>
                      <p>
                        <strong>
                          Aktuálně účinný odečet: {r.effective.valueHours} h
                        </strong>
                      </p>
                      <ol>
                        {r.corrections.map((c) => (
                          <li key={c.id}>
                            {c.valueHours} h ·{" "}
                            {new Date(c.recordedAt).toLocaleString("cs-CZ", {
                              timeZone: data.timeZone,
                            })}{" "}
                            · {c.reason}
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    <p>Bez následných oprav.</p>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      ) : (
        !error && <p role="status">Načítám inspekci…</p>
      )}
    </Modal>
  );
}
