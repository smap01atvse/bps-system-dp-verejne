import { useEffect, useRef, useState } from "react";

/** Owns the stream, including permission requests that finish after closing. */
export function useCamera(active = true) {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [request, setRequest] = useState(0);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  useEffect(() => {
    if (!active) {
      setStream(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    let acquired: MediaStream | undefined;
    setStream(null);
    setError("");
    setLoading(true);
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Kamera vyžaduje HTTPS nebo localhost a podporovaný prohlížeč.");
        acquired = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing } }, audio: false,
        });
        if (cancelled) {
          acquired.getTracks().forEach((track) => track.stop());
          return;
        }
        const element = video.current;
        if (!element) throw new Error("Náhled kamery není dostupný.");
        element.srcObject = acquired;
        await element.play();
        if (!cancelled) setStream(acquired);
      } catch (e) {
        acquired?.getTracks().forEach((track) => track.stop());
        if (!cancelled) setError(e && typeof e === "object" && "name" in e && e.name === "NotAllowedError"
          ? "Povolte v prohlížeči přístup ke kameře a zkuste to znovu."
          : "Kameru nelze spustit. Zkontrolujte její dostupnost, oprávnění a připojení přes HTTPS nebo localhost.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      acquired?.getTracks().forEach((track) => track.stop());
    };
  }, [active, facing, request]);
  return { video, stream, error, loading,
    retry: () => setRequest((n) => n + 1),
    switchCamera: () => setFacing((f) => f === "environment" ? "user" : "environment"),
  };
}
