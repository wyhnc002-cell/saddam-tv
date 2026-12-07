"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { proxyUrl } from "@/lib/client";
import { useI18n } from "@/lib/i18n";

export type PlaySource = { url: string; title: string; isLive?: boolean; poster?: string };

export default function Player({ source, onClose }: { source: PlaySource; onClose: () => void }) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  const setup = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setState("loading");
    const proxied = proxyUrl(source.url);
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const isHls = source.isLive || /\.m3u8(\?|$)/i.test(source.url);
    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, maxBufferLength: 30 });
      hlsRef.current = hls;
      hls.loadSource(proxied);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setState("ready");
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setState("error");
      });
    } else if (isHls && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = proxied;
      video.addEventListener("loadedmetadata", () => setState("ready"), { once: true });
      video.play().catch(() => {});
    } else {
      video.src = proxied;
      video.addEventListener("loadedmetadata", () => setState("ready"), { once: true });
      video.play().catch(() => {});
    }
  }, [source.url, source.isLive]);

  useEffect(() => {
    setup();
    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [setup, attempt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const fullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else v.requestFullscreen().catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black">
      <video
        ref={videoRef}
        poster={source.poster ? proxyUrl(source.poster) : undefined}
        className="h-full w-full object-contain"
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setState("error")}
      />
      {/* top bar */}
      <div className="absolute inset-x-0 top-0 flex items-center gap-3 bg-gradient-to-b from-black/80 to-transparent p-4">
        <button
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/40 text-white/80 transition hover:border-[#f5c518] hover:text-[#f5c518]"
          aria-label={t("keyBack")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white drop-shadow">{source.title}</p>
          {source.isLive && (
            <span className="mt-0.5 inline-block rounded bg-[#e11d63] px-1.5 py-0.5 text-[10px] font-black text-white">
              {t("live")}
            </span>
          )}
        </div>
      </div>

      {state === "loading" && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#f5c518]/30 border-t-[#f5c518]" />
        </div>
      )}
      {state === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-black/70 p-6 text-center">
          <div>
            <p className="text-sm text-white/80">{t("error")}</p>
            <button
              onClick={() => setAttempt((a) => a + 1)}
              className="mt-3 rounded-full bg-[#f5c518] px-5 py-2 text-sm font-bold text-[#0b1220]"
            >
              {t("retry")}
            </button>
          </div>
        </div>
      )}

      {/* bottom controls */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 bg-gradient-to-t from-black/85 to-transparent p-5">
        <button
          onClick={toggle}
          className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-[#f5c518] hover:text-[#0b1220]"
          aria-label={t("play")}
        >
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
        <button
          onClick={() => {
            const v = videoRef.current;
            if (!v) return;
            v.muted = !v.muted;
            setMuted(v.muted);
          }}
          className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25"
          aria-label="mute"
        >
          {muted ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M22 9l-6 6M16 9l6 6" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />
            </svg>
          )}
        </button>
        <button
          onClick={fullscreen}
          className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25"
          aria-label="fullscreen"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 3H5a2 2 0 00-2 2v3M16 3h3a2 2 0 012 2v3M8 21H5a2 2 0 01-2-2v-3M16 21h3a2 2 0 002-2v-3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
