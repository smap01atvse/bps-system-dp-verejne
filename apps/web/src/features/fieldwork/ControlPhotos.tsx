import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import {
  addDeviceFile,
  getDeviceResources,
  getFieldFile,
} from "../../shared/api/api-client";
import { Modal } from "../../shared/components/ui";
import { MediaIcon } from "./MediaIcon";
import { PhotoCamera } from "./PhotoCamera";
import { imageData } from "./image-data";
export type PhotoControl = { upload: () => Promise<void> };
type Image = { id: string; title: string; src: string; kind: string };
type Pending = { id: string; file: File; src: string };
export function ControlPhotos({
  deviceId,
  occurrenceId,
  disabled = false,
  canAttach = true,
  controlRef,
}: {
  deviceId: string;
  occurrenceId: string;
  disabled?: boolean;
  canAttach?: boolean;
  controlRef?: Ref<PhotoControl>;
}) {
  const [images, setImages] = useState<Image[]>([]),
    [pending, setPending] = useState<Pending[]>([]),
    [error, setError] = useState(""),
    [view, setView] = useState<Image>(),
    [documents, setDocuments] = useState<
      { id: string; title: string; url: string }[]
    >([]),
    [loaded, setLoaded] = useState(false),
    [cameraOpen, setCameraOpen] = useState(false);
  const picker = useRef<HTMLInputElement>(null),
    urls = useRef(new Set<string>());
  useEffect(
    () => () => {
      for (const url of urls.current) URL.revokeObjectURL(url);
    },
    [],
  );
  useEffect(() => {
    let alive = true;
    setImages([]);
    setError("");
    setLoaded(false);
    void getDeviceResources(deviceId, { occurrenceId })
      .then(async (data) => {
        if (!alive) return;
        setDocuments(data.documents);
        const photos: Image[] = [];
        // A bounded list from API, fetched in small batches; no anonymous image URLs.
        for (let i = 0; i < data.files.length; i += 4) {
          const batch = await Promise.all(
            data.files.slice(i, i + 4).map(async (f) => {
              const stored = await getFieldFile(f.id);
              return {
                id: f.id,
                title: f.title,
                kind: f.kind,
                src: `data:${stored.mime};base64,${stored.base64}`,
              };
            }),
          );
          photos.push(...batch);
        }
        if (alive) {
          setImages(photos);
          setLoaded(true);
        }
      })
      .catch((e) => {
        if (alive) {
          setError(e instanceof Error ? e.message : "Fotografie nelze načíst.");
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [deviceId, occurrenceId]);
  function choose(files: FileList | File[] | null) {
    if (!files) return;
    setError("");
    const list = Array.from(files);
    if (
      pending.length +
        images.filter((i) => i.kind === "CONTROL").length +
        list.length >
      20
    ) {
      setError("Ke kontrole lze připojit nejvýše 20 fotografií.");
      return;
    }
    const selected = list.map((file) => {
      const src = URL.createObjectURL(file);
      urls.current.add(src);
      return { id: crypto.randomUUID(), file, src };
    });
    setPending((old) => [...old, ...selected]);
  }
  useImperativeHandle(
    controlRef,
    () => ({
      upload: async () => {
        if (!pending.length) return;
        if (!navigator.onLine)
          throw new Error(
            "Nové fotografie vyžadují připojení. Odeberte je, chcete-li uchovat pouze výsledek offline.",
          );
        // Each successful image is removed immediately; uncertain responses retain the same UUID.
        for (const p of pending) {
          const base64 = await imageData(p.file);
          const stored = await addDeviceFile(deviceId, {
            id: p.id,
            title: p.file.name.slice(0, 160) || "Fotografie kontroly",
            mime: "image/jpeg",
            base64,
            occurrenceId,
          });
          setImages((old) =>
            old.some((i) => i.id === stored.id)
              ? old
              : [
                  ...old,
                  {
                    id: stored.id,
                    title: stored.title,
                    kind: "CONTROL",
                    src: `data:image/jpeg;base64,${base64}`,
                  },
                ],
          );
          setPending((old) => old.filter((i) => i.id !== p.id));
          URL.revokeObjectURL(p.src);
          urls.current.delete(p.src);
        }
      },
    }),
    [pending, deviceId, occurrenceId],
  );
  const references = images.filter((i) => i.kind === "REFERENCE"),
    controls = images.filter((i) => i.kind === "CONTROL");
  return (
    <section className="control-photos" aria-label="Fotografie stroje">
      <h3>Fotografie stroje:</h3>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="photo-layout">
        <div className="reference-photo" aria-label="Referenční fotografie">
          {references.length ? (
            <button
              type="button"
              className="photo-preview"
              onClick={() => setView(references[0])}
            >
              <img src={references[0]!.src} alt={references[0]!.title} />
              <span className="sr-only">Zvětšit referenční fotografii</span>
            </button>
          ) : (
            <div className="photo-placeholder">
              <MediaIcon name="photo" />
              <span>
                {loaded ? "Bez referenční fotografie" : "Načítám fotografii…"}
              </span>
            </div>
          )}
        </div>
        <div className="photo-upload-box">
          <div className="photo-upload-status">
            {pending.length
              ? `${pending.length} ${pending.length === 1 ? "nová fotografie" : "nové fotografie"}`
              : controls.length
                ? `${controls.length} uložených fotografií`
                : "Žádné fotografie"}
          </div>
          {pending[0] && (
            <img
              className="pending-photo-preview"
              src={pending[0].src}
              alt="Nová fotografie kontroly"
            />
          )}
          {canAttach && (
            <div className="photo-actions">
              <button
                type="button"
                disabled={disabled}
                onClick={() => picker.current?.click()}
              >
                <MediaIcon name="folder" />
                Vložit ze složky
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => setCameraOpen(true)}
              >
                <MediaIcon name="camera" />
                Vyfotit
              </button>
            </div>
          )}
          <input
            ref={picker}
            className="sr-only"
            tabIndex={-1}
            type="file"
            accept="image/jpeg,image/png"
            multiple
            aria-label="Vložit fotografie ze složky"
            disabled={disabled}
            onChange={(e) => {
              choose(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {(controls.length > 0 || pending.length > 0 || references.length > 1) && (
        <div className="photo-thumbnails">
          {[...references.slice(1), ...controls].map((i) => (
            <button
              type="button"
              className="photo-thumb"
              key={i.id}
              onClick={() => setView(i)}
              aria-label={`Zvětšit ${i.kind === "REFERENCE" ? "referenční fotografii" : "fotografii kontroly"} ${i.title}`}
            >
              <img src={i.src} alt={i.title} />
              <span>{i.kind === "REFERENCE" ? "Referenční" : "Uložená"}</span>
            </button>
          ))}
          {pending.map((i) => (
            <div className="photo-thumb pending-photo" key={i.id}>
              <img src={i.src} alt={i.file.name} />
              <button
                type="button"
                className="remove-photo"
                disabled={disabled}
                onClick={() => {
                  URL.revokeObjectURL(i.src);
                  urls.current.delete(i.src);
                  setPending((old) => old.filter((p) => p.id !== i.id));
                }}
                aria-label={`Odebrat novou fotografii ${i.file.name}`}
              >
                ×
              </button>
              <span>Připravená k uložení</span>
            </div>
          ))}
        </div>
      )}
      {pending.length > 0 && (
        <p className="photo-save-hint">
          Nové fotografie se odešlou společně s akcí Uložit. Vyžadují připojení.
        </p>
      )}
      {!!documents.length && (
        <details className="device-document-links">
          <summary>Dokumentace zařízení</summary>
          {documents.map((d) => (
            <p key={d.id}>
              <a href={d.url} rel="noopener noreferrer" target="_blank">
                {d.title} ↗
              </a>
            </p>
          ))}
        </details>
      )}
      {cameraOpen && canAttach && !disabled && (
        <PhotoCamera close={() => setCameraOpen(false)} captured={(file) => choose([file])} />
      )}
      {view && (
        <Modal
          title={view.title}
          className="photo-lightbox"
          close={() => setView(undefined)}
        >
          <img src={view.src} alt={view.title} />
        </Modal>
      )}
    </section>
  );
}
