"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { useI18n } from "@/lib/i18n";

export function QrCanvas({ text, size = 220 }: { text: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    QRCode.toCanvas(ref.current, text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0b1220", light: "#ffffff" },
    }).catch(() => {});
  }, [text, size]);
  return <canvas ref={ref} className="rounded-xl shadow-[0_0_40px_rgba(245,197,24,0.25)]" />;
}

export function QrScanner({
  onDetect,
  onClose,
}: {
  onDetect: (text: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastRef = useRef<string>("");
  const doneRef = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const video = videoRef.current;
      if (video && video.readyState === video.HAVE_ENOUGH_DATA) {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 480 / video.videoWidth);
        canvas.width = Math.max(1, Math.floor(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.floor(video.videoHeight * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(img.data, img.data.length / img.height, img.height, {
            inversionAttempts: "dontInvert",
          });
          if (code && code.data && code.data !== lastRef.current) {
            lastRef.current = code.data;
            if (!doneRef.current) {
              doneRef.current = true;
              onDetect(code.data);
            }
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((tr) => tr.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
        raf = requestAnimationFrame(tick);
      })
      .catch(() => setError(t("cameraErr")));

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#f5c518]/30 bg-[#0b1220] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-[#f5c518]">{t("scanQr")}</h3>
          <button onClick={onClose} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70 hover:border-white/40">
            {t("close")}
          </button>
        </div>
        <div className="relative overflow-hidden rounded-xl bg-black aspect-square">
          <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
          <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-[#f5c518]/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          <div className="scan-laser pointer-events-none absolute inset-x-6 h-0.5 bg-[#f5c518]" />
        </div>
        <p className="mt-3 text-center text-xs text-white/60">{error ?? t("waitingQr")}</p>
      </div>
    </div>
  );
}
