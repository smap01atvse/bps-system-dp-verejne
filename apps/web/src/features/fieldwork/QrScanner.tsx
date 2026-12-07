import { MediaIcon } from "./MediaIcon";
import { useCamera } from "./use-camera";
import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { verifyDeviceQr } from "../../shared/api/api-client";
type Props = { name?: string } & (
  | {
      executionId: string;
      deviceId: string;
      verified: (ids: string[]) => void;
      scanCode?: never;
    }
  | {
      executionId?: never;
      deviceId?: never;
      verified?: never;
      scanCode: (code: string) => Promise<void>;
    }
);
export function QrScanner(props: Props) {
  const { name } = props;
  const alive = useRef(true), sending = useRef(false);
  const [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [paused, setPaused] = useState(false);
  const camera = useCamera(!paused);
  const checkRef = useRef(check);
  useEffect(() => { checkRef.current = check; });
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    if (!camera.stream || paused) return;
    let disposed = false;
    let controls: IScannerControls | undefined;
    void new BrowserQRCodeReader().decodeFromStream(camera.stream, camera.video.current!, (result) => {
      if (!disposed && result) void checkRef.current(result.getText());
    }).then((scanner) => {
      if (disposed) scanner.stop();
      else controls = scanner;
    }).catch(() => {
      if (!disposed) {
        setPaused(true);
        setError("Čtení QR kódu se nepodařilo spustit. Zkuste kameru znovu.");
      }
    });
    return () => { disposed = true; controls?.stop(); };
  }, [camera.stream, camera.video, paused]);
  async function check(value: string) {
    if (!alive.current || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    setPaused(true);
    try {
      if (props.scanCode) await props.scanCode(value.trim());
      else {
        const result = await verifyDeviceQr(props.executionId, {
          deviceId: props.deviceId,
          code: value.trim(),
        });
        if (alive.current) props.verified(result.deviceIds);
      }
    } catch (e) {
      if (alive.current)
        setError(e instanceof Error ? e.message : "QR nebyl ověřen.");
    } finally {
      sending.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className="qr-scanner" aria-label="Ověření zařízení">
      {name && (
        <>
          <h3 className="sr-only">Ověřte zařízení: {name}</h3>
          <p className="qr-device-name">{name}</p>
        </>
      )}
      {(error || camera.error) && <p role="alert">{error || camera.error}</p>}
      {camera.loading && !paused && <p role="status">Spouštím kameru…</p>}
      <div className="qr-target">
        <video ref={camera.video} autoPlay muted playsInline className="qr-video" />
        <svg
          className="qr-corners"
          viewBox="0 0 230 230"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M1 38V13Q1 1 13 1H38 M192 1H217Q229 1 229 13V38 M229 192V217Q229 229 217 229H192 M38 229H13Q1 229 1 217V192" />
        </svg>
      </div>
      <p className="qr-instruction">Namiřte kameru na štítek s QR kódem</p>
      <button type="button" className="qr-camera-action"
        disabled={busy || camera.loading}
        onClick={() => {
          setError("");
          if (paused) setPaused(false);
          else camera.retry();
        }}>
        <MediaIcon name="camera" /> Spustit kameru znovu
      </button>
      <button type="button" className="secondary" disabled={busy || camera.loading || paused}
        onClick={camera.switchCamera}>Přepnout kameru</button>
      <details className="qr-fallback">
        <summary>Zadat kód ze štítku</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void check(code);
          }}
        >
          <label className="field">
            Náhradní zadání kódu ze štítku
            <input
              value={code}
              maxLength={160}
              required
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button disabled={busy}>{busy ? "Ověřuji…" : "Ověřit kód"}</button>
        </form>
        <p className="hint">
          QR identifikuje zařízení. Nepotvrzuje fyzickou přítomnost.
        </p>
      </details>
    </section>
  );
}
