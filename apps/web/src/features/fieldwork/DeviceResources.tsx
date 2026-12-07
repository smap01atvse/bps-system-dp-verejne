import { MediaIcon } from "./MediaIcon";
import { Modal } from "../../shared/components/ui";
import { imageData } from "./image-data";
import { useEffect, useState, useRef } from "react";
import {
  addDeviceDocument,
  addDeviceFile,
  getDeviceResources,
  getFieldFile,
} from "../../shared/api/api-client";
export function DeviceResources({
  deviceId,
  occurrenceId,
  canManage = false,
  canAttach = false,
}: {
  deviceId: string;
  occurrenceId?: string;
  canManage?: boolean;
  canAttach?: boolean;
}) {
  const folder = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const retry = useRef<{ fingerprint: string; id: string }>(undefined);
  function operation(body: unknown) {
    const fingerprint = JSON.stringify(body);
    if (retry.current?.fingerprint !== fingerprint)
      retry.current = { fingerprint, id: crypto.randomUUID() };
    return retry.current.id;
  }
  const [data, setData] =
      useState<Awaited<ReturnType<typeof getDeviceResources>>>(),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [title, setTitle] = useState(""),
    [url, setUrl] = useState(""),
    [photo, setPhoto] = useState<File>(),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState<{ title: string; base64: string }>();
  useEffect(() => {
    let live = true;
    void getDeviceResources(deviceId, { occurrenceId })
      .then((d) => {
        if (live) setData(d);
        void (async () => {
          const loaded: Record<string, string> = {};
          for (let i = 0; i < d.files.length; i += 4) {
            await Promise.all(
              d.files.slice(i, i + 4).map(async (f) => {
                const file = await getFieldFile(f.id);
                loaded[f.id] = `data:image/jpeg;base64,${file.base64}`;
              }),
            );
          }
          if (live) setThumbnails(loaded);
        })().catch((e) => {
          if (live) setError(e.message);
        });
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [deviceId, occurrenceId, refresh]);
  async function upload() {
    if (!photo) return;
    setBusy(true);
    setError("");
    try {
      const base64 = await imageData(photo);
      await addDeviceFile(deviceId, {
        id: operation({ base64, title, occurrenceId }),
        title: title.trim() || photo.name,
        mime: "image/jpeg",
        base64,
        ...(occurrenceId ? { occurrenceId } : {}),
      });
      setPhoto(undefined);
      setTitle("");
      setRefresh((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fotografie nebyla uložena.");
    } finally {
      setBusy(false);
    }
  }
  async function document() {
    setBusy(true);
    setError("");
    try {
      await addDeviceDocument(deviceId, {
        id: operation({ title, url }),
        title,
        url,
      });
      setTitle("");
      setUrl("");
      setRefresh((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odkaz nebyl uložen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="device-resources">
      <h3>Fotografie a dokumentace zařízení</h3>
      {error && <p role="alert">{error}</p>}
      {data?.documents.map((d) => (
        <p key={d.id}>
          <a href={d.url} target="_blank" rel="noopener noreferrer">
            {d.title} ↗
          </a>
        </p>
      ))}
      <div className="photo-thumbnails">
        {data?.files.map((f) => (
          <div key={f.id}>
            <button
              type="button"
              className="photo-thumb"
              onClick={() =>
                void getFieldFile(f.id)
                  .then(setPreview)
                  .catch((e) => setError(e.message))
              }
            >
              {thumbnails[f.id] && <img src={thumbnails[f.id]} alt={f.title} />}
              <span>
                {f.title} ({f.kind === "CONTROL" ? "kontrola" : "referenční"})
              </span>
            </button>
          </div>
        ))}
      </div>
      {preview && (
        <Modal
          title={preview.title}
          className="photo-lightbox"
          close={() => setPreview(undefined)}
        >
          <figure>
            <img
              className="field-photo"
              src={`data:image/jpeg;base64,${preview.base64}`}
              alt={preview.title}
            />
            <figcaption>{preview.title}</figcaption>
          </figure>
        </Modal>
      )}
      {(canManage || canAttach) && (
        <>
          <label className="field">
            Popis fotografie nebo dokumentu
            <input
              value={title}
              maxLength={160}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <div className="photo-upload-box reference-upload">
            <div className="photo-upload-status">
              {photo ? photo.name : "Žádná nová fotografie"}
            </div>
            <div className="photo-actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => folder.current?.click()}
              >
                <MediaIcon name="folder" />
                Vložit ze složky
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => camera.current?.click()}
              >
                <MediaIcon name="camera" />
                Vyfotit
              </button>
            </div>
            <input
              ref={folder}
              className="sr-only"
              aria-label="Vybrat referenční fotografii"
              type="file"
              accept="image/jpeg,image/png"
              disabled={busy}
              onChange={(e) => setPhoto(e.target.files?.[0])}
            />
            <input
              ref={camera}
              className="sr-only"
              aria-label="Vyfotit referenční fotografii"
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              disabled={busy}
              onChange={(e) => setPhoto(e.target.files?.[0])}
            />
          </div>
          <button
            disabled={busy || !photo || !navigator.onLine}
            onClick={() => void upload()}
          >
            Uložit fotografii
          </button>
          {canManage && !occurrenceId && (
            <>
              <label className="field">
                HTTPS odkaz na dokumentaci
                <input
                  type="url"
                  value={url}
                  maxLength={2000}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </label>
              <button
                disabled={busy || !title.trim() || !url || !navigator.onLine}
                onClick={() => void document()}
              >
                Přidat dokumentaci
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
