import { useEffect, useRef, useState } from "react";
import { Modal } from "../../shared/components/ui";
import { useCamera } from "./use-camera";

export function PhotoCamera({ close, captured }: {
  close: () => void;
  captured: (file: File) => void;
}) {
  const camera = useCamera();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function capture() {
    const video = camera.video.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setError("Počkejte, až se zobrazí náhled kamery.");
      return;
    }
    setBusy(true);
    setError("");
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Fotografii nelze vytvořit.");
      setBusy(false);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!alive.current) return;
      if (blob) {
        captured(new File([blob], `kontrola-${Date.now()}.jpg`, { type: "image/jpeg" }));
        close();
      } else {
        setError("Fotografii nelze vytvořit. Zkuste to znovu.");
        setBusy(false);
      }
    }, "image/jpeg", 0.9);
  }
  return <Modal title="Vyfotit zařízení" className="photo-camera-dialog" close={close} closeDisabled={busy}>
    {(error || camera.error) && <p role="alert" className="error">{error || camera.error}</p>}
    {camera.loading && <p role="status">Spouštím kameru…</p>}
    <video ref={camera.video} autoPlay muted playsInline className="photo-camera-video" aria-label="Náhled kamery" />
    <div className="form-actions">
      <button type="button" className="secondary" disabled={busy || camera.loading} onClick={camera.error ? camera.retry : camera.switchCamera}>
        {camera.error ? "Spustit kameru znovu" : "Přepnout kameru"}
      </button>
      <button type="button" disabled={busy || camera.loading || !camera.stream || !!camera.error} onClick={capture}>
        {busy ? "Připravuji fotografii…" : "Vyfotit"}
      </button>
    </div>
  </Modal>;
}
