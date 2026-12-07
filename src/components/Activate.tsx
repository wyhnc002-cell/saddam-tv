"use client";
import { useState } from "react";
import { LogoWord } from "./Logo";
import { QrScanner } from "./Qr";
import { useI18n } from "@/lib/i18n";
import { APP_VERSION, detectDevice, parseScan, redeemCode, saveProfile } from "@/lib/client";

export default function Activate({
  onDone,
  notice,
}: {
  onDone: () => void;
  notice?: { kind: "ok" | "err"; text: string } | null;
}) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const redeem = async (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    // accepts: plain code, QR site link (?code=..&x=..), or legacy JSON
    const parsed = parseScan(clean);
    if (parsed && parsed.kind === "xtream") {
      saveProfile(parsed.profile);
      setInfo(t("flashXtream"));
      return;
    }
    const finalCode = parsed ? parsed.code : clean.toUpperCase();
    if (parsed && parsed.kind === "activation" && parsed.xtream) saveProfile(parsed.xtream);
    setBusy(true);
    setError(null);
    const res = await redeemCode(finalCode);
    setBusy(false);
    if (!res.ok) {
      setError(res.error === "already_used" ? t("usedCode") : t("invalidCode"));
      return;
    }
    onDone();
  };

  const handleScan = (text: string) => {
    setScanning(false);
    const result = parseScan(text);
    if (!result) {
      setError(t("invalidCode"));
      return;
    }
    if (result.kind === "xtream") {
      saveProfile(result.profile);
      setError(null);
      return;
    }
    if (result.kind === "activation" && result.xtream) saveProfile(result.xtream);
    setCode(result.code);
    void redeem(result.code);
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#05080f] p-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#f5c518]/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-[#1d4ed8]/10 blur-3xl" />
      </div>

      <LogoWord size={92} className="relative mb-8" />

      <div className="relative w-full max-w-md rounded-2xl border border-[#f5c518]/25 bg-[#0b1220]/90 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
        <h1 className="text-lg font-extrabold text-white">{t("code")}</h1>
        <p className="mt-1 text-xs leading-relaxed text-white/55">{t("activateDesc")}</p>

        {notice && (
          <p
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              notice.kind === "ok"
                ? "border-[#22c55e]/40 bg-[#22c55e]/10 text-[#86efac]"
                : "border-red-500/40 bg-red-500/10 text-red-300"
            }`}
          >
            {notice.text}
          </p>
        )}

        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void redeem(code);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="SDD-XXXX-XXXX أو رابط QR"
            dir="ltr"
            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-center font-mono text-sm tracking-[0.2em] text-[#ffe9a3] outline-none transition focus:border-[#f5c518]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-5 py-3 text-sm font-black text-[#1a1400] transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "..." : t("activate")}
          </button>
        </form>

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
        {info && (
          <p className="mt-3 rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#86efac]">
            {info}
          </p>
        )}

        <div className="my-5 flex items-center gap-3 text-[10px] text-white/30">
          <div className="h-px flex-1 bg-white/10" />
          QR
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          onClick={() => setScanning(true)}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#f5c518]/40 bg-[#f5c518]/10 px-4 py-3 text-sm font-bold text-[#ffe9a3] transition hover:bg-[#f5c518]/20"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <path d="M14 14h3v3h-3zM20 14h1M14 20h1M18 18h3v3h-3z" />
          </svg>
          {t("scanQr")}
        </button>

        <div className="mt-5 grid grid-cols-3 gap-2">
          {[t("step1"), t("step2"), t("step3")].map((label, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-center">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f5c518]/20 text-[10px] font-black text-[#ffe9a3]">
                {i + 1}
              </span>
              <span className="text-[9px] leading-snug text-white/60">{label}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 text-center text-[10px] leading-relaxed text-white/40">{t("getCodes")}</p>
      </div>

      <p className="relative mt-6 text-[10px] text-white/30">
        SADDAM v{APP_VERSION} · {detectDevice()}
      </p>

      <a
        href="/admin"
        className="relative mt-2 flex items-center gap-1.5 text-[11px] font-bold text-white/40 transition hover:text-[#f5c518]"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
        </svg>
        {t("navAdmin")} — /admin
      </a>

      {scanning && <QrScanner onDetect={handleScan} onClose={() => setScanning(false)} />}
    </div>
  );
}
