"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { onInstallAvailability, promptInstall } from "@/lib/install";
import {
  APP_VERSION,
  daysBetween,
  detectDevice,
  fmtDateTime,
  loadSession,
  maskCode,
  saveSession,
  type Prefs,
  type Session,
  type XtreamProfile,
} from "@/lib/client";

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition ${
        on ? "border-[#f5c518] bg-[#f5c518]/30" : "border-white/20 bg-white/5"
      }`}
      role="switch"
      aria-checked={on}
    >
      <span
        className={`absolute top-0.5 h-5.5 w-5.5 rounded-full transition-all ${
          on ? "start-6 bg-[#f5c518]" : "start-0.5 bg-white/60"
        }`}
        style={{ height: 22, width: 22 }}
      />
    </button>
  );
}

function Card({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#12203c]/80 px-4 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f5c518]/15 text-[#f5c518]">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] text-white/50">{label}</p>
        <p className="truncate text-sm font-black text-white" dir="ltr">{value}</p>
      </div>
    </div>
  );
}

export default function AccountSettings({
  mode,
  session,
  profile,
  prefs,
  onPrefsChange,
  onSessionChange,
  onProfileChange,
  onOpenConnect,
  onLogout,
}: {
  mode: "account" | "settings";
  session: Session;
  profile: XtreamProfile | null;
  prefs: Prefs;
  onPrefsChange: (p: Prefs) => void;
  onSessionChange: (s: Session) => void;
  onProfileChange: (p: XtreamProfile | null) => void;
  onOpenConnect: () => void;
  onLogout: () => void;
}) {
  const { t, lang, setLang } = useI18n();
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => onInstallAvailability(setCanInstall), []);

  const doRecharge = async () => {
    setMsg(null);
    const res = await fetch("/api/activate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, deviceName: detectDevice() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error === "already_used" ? t("usedCode") : t("invalidCode"));
      return;
    }
    const now = Date.now();
    const base = session.expiresAt > now ? session.expiresAt : now;
    const next: Session = {
      ...session,
      durationDays: session.durationDays + data.durationDays,
      expiresAt: base + data.durationDays * 86400000,
    };
    saveSession(next);
    onSessionChange(next);
    if (data.xtream) {
      onProfileChange({
        portal: data.xtream.portal,
        username: data.xtream.username,
        password: data.xtream.password,
        label: data.xtream.label,
      });
    }
    setRechargeOpen(false);
    setCode("");
    setMsg(t("saved"));
  };

  if (mode === "account") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f5c518]/30 bg-gradient-to-r from-[#f5c518]/15 to-transparent px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
            <span className="text-sm font-black text-[#ffe9a3]">{t("subscriptionActive")}</span>
          </div>
          <span className="rounded-full border border-[#f5c518]/50 px-4 py-1.5 text-sm font-black text-[#ffe9a3]">
            {daysBetween(session.expiresAt)} {t("daysLeft")}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Card label={t("identifier")} value={maskCode(session.code)} icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8V6a2 2 0 012-2h6a2 2 0 012 2v2"/></svg>} />
          <Card label={t("expire")} value={fmtDateTime(session.expiresAt, lang)} icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>} />
          <Card label={t("screens")} value="1 / 1" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>} />
          <Card label={t("device")} value={detectDevice()} icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>} />
          <Card label={t("version")} value={`v${APP_VERSION}`} icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v.01M12 12v4"/></svg>} />
          <Card label={t("catalogUpdated")} value={fmtDateTime(Date.now(), lang)} icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 11-3-6.7M21 3v6h-6"/></svg>} />
        </div>

        <button
          onClick={() => setRechargeOpen(true)}
          className="flex w-full items-center gap-4 rounded-2xl border border-[#f5c518]/50 bg-gradient-to-r from-[#f5c518]/25 to-[#f5c518]/5 px-5 py-4 text-start transition hover:from-[#f5c518]/35"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f5c518]/20 text-[#f5c518]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black text-[#ffe9a3]">{t("recharge")}</span>
            <span className="block text-[11px] leading-relaxed text-white/60">{t("rechargeDesc")}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#f5c518]"><path d="M9 6l6 6-6 6"/></svg>
        </button>

        <div>
          <p className="mb-2 text-xs font-black tracking-widest text-white/60">{t("myProfile")}</p>
          <div className="rounded-xl border border-white/10 bg-[#12203c]/80 p-4">
            {profile ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#22c55e]/15 text-[#22c55e]">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l5 5L20 7"/></svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-white">{profile.label || "Xtream"}</p>
                  <p className="truncate text-[11px] text-white/50" dir="ltr">{profile.portal} · {profile.username}</p>
                </div>
                <button
                  onClick={() => onProfileChange(null)}
                  className="rounded-full border border-red-500/40 px-4 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/10"
                >
                  {t("disconnect")}
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenConnect}
                className="w-full rounded-xl border border-dashed border-[#f5c518]/40 py-4 text-sm font-bold text-[#ffe9a3] transition hover:bg-[#f5c518]/10"
              >
                {t("connect")}
              </button>
            )}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-black tracking-widest text-white/60">{t("accountSettings")}</p>
          <div className="space-y-2">
            <button
              onClick={() => setInstallOpen(true)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#12203c]/80 px-4 py-3 text-start transition hover:border-[#f5c518]/50"
            >
              <span className="text-[#38bdf8]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>
              </span>
              <span className="flex-1 text-sm font-bold text-white">{t("installApp")}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/40"><path d="M9 6l6 6-6 6"/></svg>
            </button>
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#12203c]/80 px-4 py-3 text-start transition hover:border-red-500/50"
            >
              <span className="text-red-400">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
              </span>
              <span className="flex-1 text-sm font-bold text-white">{t("exitApp")}</span>
            </button>
          </div>
        </div>

        {msg && <p className="rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#86efac]">{msg}</p>}

        {rechargeOpen && (
          <Modal title={t("recharge")} onClose={() => setRechargeOpen(false)}>
            <p className="mb-3 text-xs leading-relaxed text-white/60">{t("rechargeDesc")}</p>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="SDD-XXXX-XXXX"
                dir="ltr"
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-center font-mono text-sm tracking-widest text-[#ffe9a3] outline-none focus:border-[#f5c518]"
              />
              <button onClick={doRecharge} className="rounded-xl bg-[#f5c518] px-5 py-3 text-sm font-black text-[#1a1400]">
                {t("activate")}
              </button>
            </div>
          </Modal>
        )}
        {installOpen && (
          <Modal title={t("installApp")} onClose={() => setInstallOpen(false)}>
            {canInstall && (
              <button
                onClick={async () => {
                  const ok = await promptInstall();
                  if (ok) setInstallOpen(false);
                }}
                className="mb-4 w-full rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] py-3 text-sm font-black text-[#1a1400]"
              >
                {t("installNow")}
              </button>
            )}
            <p className="text-sm leading-relaxed text-white/70">{t("installDesc")}</p>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="rounded-2xl border border-white/10 bg-[#12203c]/80 p-5">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-black text-[#ffe9a3]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>
          {t("preferences")}
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-white">{t("language")}</p>
            </div>
            <div className="flex gap-1 rounded-full border border-white/15 p-1">
              {(["ar", "fr"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`rounded-full px-4 py-1.5 text-xs font-black transition ${
                    lang === l ? "bg-[#f5c518] text-[#1a1400]" : "text-white/60 hover:text-white"
                  }`}
                >
                  {l === "ar" ? "العربية" : "Français"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-bold text-white">{t("simpleHome")}</p>
              <p className="text-[11px] text-white/50">{t("simpleHomeDesc")}</p>
            </div>
            <Toggle on={prefs.simpleHome} onChange={(v) => onPrefsChange({ ...prefs, simpleHome: v })} />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-bold text-white">{t("helpKeys")}</p>
              <p className="text-[11px] text-white/50">{t("helpKeysDesc")}</p>
            </div>
            <Toggle on={prefs.helpKeys} onChange={(v) => onPrefsChange({ ...prefs, helpKeys: v })} />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-bold text-white">{t("clearData")}</p>
              <p className="text-[11px] text-white/50">{t("clearDataDesc")}</p>
            </div>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="rounded-full border border-red-500/40 px-4 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/10"
            >
              {t("clearData")}
            </button>
          </div>
        </div>
      </div>
      <p className="text-center text-[10px] text-white/30">SADDAM v{APP_VERSION} · session {loadSession()?.code ?? "-"}</p>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-[#f5c518]/30 bg-[#0b1220] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-black text-[#ffe9a3]">{title}</h3>
          <button onClick={onClose} className="text-white/50 hover:text-white" aria-label="close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
