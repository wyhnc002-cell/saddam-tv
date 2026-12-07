"use client";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useI18n } from "@/lib/i18n";

const LETTERS = ["S", "A", "D", "D", "A", "M"];

export default function Intro({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage(1), 150),
      setTimeout(() => setStage(2), 900),
      setTimeout(() => setStage(3), 2100),
      setTimeout(() => onDone(), 3600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#05080f] transition-opacity duration-700 ${
        stage >= 3 ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* ambient glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f5c518]/10 blur-3xl animate-pulse-slow" />
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_at_center,transparent_35%,#05080f_85%)]" />
        {/* scanlines */}
        <div className="absolute inset-0 intro-scanlines" />
      </div>

      <div className={`relative transition-all duration-700 ${stage >= 1 ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>
        <div className="logo-glow rounded-full">
          <LogoMark size={140} />
        </div>
      </div>

      <div className="relative mt-6 flex items-center gap-[0.35em] text-4xl sm:text-6xl font-black">
        {LETTERS.map((l, i) => (
          <span
            key={i}
            className="letter-in inline-block text-transparent bg-clip-text bg-gradient-to-b from-[#fff3c4] via-[#f5c518] to-[#a97b00] drop-shadow-[0_0_18px_rgba(245,197,24,0.45)]"
            style={{ animationDelay: `${900 + i * 110}ms` }}
          >
            {l}
          </span>
        ))}
      </div>

      <div
        className={`relative mt-4 h-px w-64 overflow-hidden bg-white/10 transition-opacity duration-500 ${
          stage >= 2 ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="shimmer-bar h-full w-1/3 bg-gradient-to-r from-transparent via-[#f5c518] to-transparent" />
      </div>

      <p
        className={`relative mt-4 text-sm sm:text-base text-[#e8d9a0]/80 tracking-wide transition-all duration-700 ${
          stage >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        {t("tagline")}
      </p>

      <button
        onClick={onDone}
        className="absolute bottom-8 rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs text-white/70 transition hover:border-[#f5c518]/60 hover:text-[#f5c518]"
      >
        {t("skipIntro")}
      </button>
    </div>
  );
}
