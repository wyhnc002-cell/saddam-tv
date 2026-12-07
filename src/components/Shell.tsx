"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  clearProfile,
  loadPrefs,
  loadProfile,
  parseScan,
  redeemCode,
  savePrefs,
  saveProfile,
  type Prefs,
  type Session,
  type XtreamProfile,
} from "@/lib/client";
import { LogoMark } from "./Logo";
import Player, { type PlaySource } from "./Player";
import { QrScanner } from "./Qr";
import Home from "./sections/Home";
import Live from "./sections/Live";
import Vod from "./sections/Vod";
import AccountSettings from "./sections/AccountSettings";

type Tab = "home" | "live" | "movies" | "series" | "settings" | "account";

const NAV: { key: Tab; icon: string }[] = [
  { key: "home", icon: "M3 10.5L12 3l9 7.5M5 9.5V21h14V9.5" },
  { key: "live", icon: "M4 6h16v12H4zM8 2l4 4 4-4M10 10l4 2.5-4 2.5z" },
  { key: "movies", icon: "M4 4h16v16H4zM4 9h16M9 4v16M14 4v16" },
  { key: "series", icon: "M4 5h16v11H4zM10 8.5l4 2-4 2zM8 20h8" },
  { key: "settings", icon: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" },
  { key: "account", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" },
];

export default function Shell({
  session,
  onSessionChange,
  onLogout,
}: {
  session: Session;
  onSessionChange: (s: Session) => void;
  onLogout: () => void;
}) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<Tab>("home");
  const [profile, setProfile] = useState<XtreamProfile | null>(null);
  const [prefs, setPrefs] = useState<Prefs>({ simpleHome: false, helpKeys: true });
  const [play, setPlay] = useState<PlaySource | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    setProfile(loadProfile());
    setPrefs(loadPrefs());
    const iv = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(iv);
  }, []);

  const updatePrefs = (p: Prefs) => {
    setPrefs(p);
    savePrefs(p);
  };
  const updateProfile = (p: XtreamProfile | null) => {
    setProfile(p);
    if (p) saveProfile(p);
    else clearProfile();
  };

  const tabLabel: Record<Tab, string> = {
    home: t("navHome"),
    live: t("navTv"),
    movies: t("navMovies"),
    series: t("navSeries"),
    settings: t("navSettings"),
    account: t("navAccount"),
  };

  const needConnect = (
    <div className="grid min-h-[50vh] place-items-center rounded-2xl border border-dashed border-[#f5c518]/30 bg-[#0d1730]/50 p-10 text-center">
      <div>
        <p className="mb-4 text-sm text-white/60">{t("needConnect")}</p>
        <button
          onClick={() => setConnectOpen(true)}
          className="rounded-full bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-7 py-3 text-sm font-black text-[#1a1400]"
        >
          {t("connect")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#05080f] text-white">
      {/* sidebar */}
      <aside className="flex w-[76px] shrink-0 flex-col items-center gap-1 border-e border-white/10 bg-gradient-to-b from-[#12203c] to-[#070b16] py-4 lg:w-[92px]">
        <button onClick={() => setTab("home")} className="mb-3 transition hover:scale-105" aria-label="SADDAM">
          <LogoMark size={52} />
        </button>
        {NAV.map((n) => (
          <button
            key={n.key}
            onClick={() => setTab(n.key)}
            className={`flex w-[64px] flex-col items-center gap-1 rounded-xl py-2.5 transition lg:w-[80px] ${
              tab === n.key
                ? "bg-[#f5c518]/15 text-[#ffe9a3] shadow-[inset_0_0_0_1px_rgba(245,197,24,0.5)]"
                : "text-white/55 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={n.icon} />
            </svg>
            <span className="text-[10px] font-bold">{tabLabel[n.key]}</span>
          </button>
        ))}
        <div className="mt-auto flex flex-col items-center gap-2">
          <a
            href="/admin"
            className="grid h-10 w-10 place-items-center rounded-xl text-white/45 transition hover:bg-white/5 hover:text-[#f5c518]"
            title={t("navAdmin")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/></svg>
          </a>
          <button
            onClick={onLogout}
            className="grid h-10 w-10 place-items-center rounded-xl bg-black/50 text-[#f5c518] transition hover:bg-red-500/20 hover:text-red-300"
            title={t("exitApp")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v9M8.5 6.5a5.5 5.5 0 107 0"/></svg>
          </button>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 border-b border-white/10 bg-[#0b1220]/80 px-5 py-3 backdrop-blur">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tabular-nums text-[#ffe9a3]">
              {now.toLocaleTimeString(lang === "ar" ? "ar-DZ" : "fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <span className="text-xs text-white/50">
              {now.toLocaleDateString(lang === "ar" ? "ar-DZ" : "fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </span>
          </div>
          <h1 className="ms-auto hidden text-sm font-black tracking-wide text-white/80 sm:block">{tabLabel[tab]}</h1>
          <span className="rounded-full border border-[#f5c518]/40 bg-[#f5c518]/10 px-3 py-1 text-[10px] font-black text-[#ffe9a3]">
            {t("general")}
          </span>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {tab === "home" && (
            <Home profile={profile} prefs={prefs} onPlay={setPlay} onOpenConnect={() => setConnectOpen(true)} onNavigate={(x) => setTab(x as Tab)} />
          )}
          {tab === "live" && (profile ? <Live profile={profile} onPlay={setPlay} /> : needConnect)}
          {tab === "movies" && (profile ? <Vod kind="movies" profile={profile} onPlay={setPlay} /> : needConnect)}
          {tab === "series" && (profile ? <Vod kind="series" profile={profile} onPlay={setPlay} /> : needConnect)}
          {tab === "account" && (
            <AccountSettings
              mode="account"
              session={session}
              profile={profile}
              prefs={prefs}
              onPrefsChange={updatePrefs}
              onSessionChange={onSessionChange}
              onProfileChange={updateProfile}
              onOpenConnect={() => setConnectOpen(true)}
              onLogout={onLogout}
            />
          )}
          {tab === "settings" && (
            <AccountSettings
              mode="settings"
              session={session}
              profile={profile}
              prefs={prefs}
              onPrefsChange={updatePrefs}
              onSessionChange={onSessionChange}
              onProfileChange={updateProfile}
              onOpenConnect={() => setConnectOpen(true)}
              onLogout={onLogout}
            />
          )}
        </main>

        {prefs.helpKeys && (
          <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-white/10 bg-[#0b1220]/90 px-4 py-2 text-[10px] text-white/45">
            <span><b className="text-[#ffe9a3]">←→</b> {t("keyCats")}</span>
            <span><b className="text-[#ffe9a3]">↑↓</b> {t("keyChans")}</span>
            <span><b className="rounded bg-[#f5c518] px-1.5 py-0.5 font-black text-[#1a1400]">OK</b> {t("keyOpen")}</span>
            <span><b className="rounded bg-white/20 px-1.5 py-0.5 font-black text-white">ESC</b> {t("keyBack")}</span>
            <span><b className="rounded bg-white/20 px-1.5 py-0.5 font-black text-white">M</b> {t("keyMenu")}</span>
          </footer>
        )}
      </div>

      {play && <Player source={play} onClose={() => setPlay(null)} />}

      {connectOpen && (
        <ConnectModal
          onClose={() => setConnectOpen(false)}
          onScan={() => setScanning(true)}
          onSave={(p) => {
            updateProfile(p);
            setConnectOpen(false);
          }}
        />
      )}
      {scanning && (
        <QrScanner
          onClose={() => setScanning(false)}
          onDetect={(text) => {
            setScanning(false);
            const result = parseScan(text);
            if (!result) return;
            if (result.kind === "xtream") {
              updateProfile(result.profile);
              setConnectOpen(false);
              return;
            }
            if (result.kind === "activation" && result.xtream) updateProfile(result.xtream);
            // activation / recharge link scanned from inside the app
            void redeemCode(result.code).then((res) => {
              if (res.ok) onSessionChange(res.session);
            });
          }}
        />
      )}
    </div>
  );
}

function ConnectModal({
  onClose,
  onSave,
  onScan,
}: {
  onClose: () => void;
  onSave: (p: XtreamProfile) => void;
  onScan: () => void;
}) {
  const { t } = useI18n();
  const [portal, setPortal] = useState("http://");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const pastedQr = parseScan(portal)?.kind === "xtream";

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-[#f5c518]/30 bg-[#0b1220] p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-sm font-black text-[#ffe9a3]">{t("connect")}</h3>
        <p className="mt-1 mb-1 text-[11px] text-white/50">{t("connectDesc")}</p>
        <p className="mb-4 text-[10px] leading-relaxed text-[#ffe9a3]/70">{t("opPortalHint")}</p>
        <div className="space-y-2">
          <input value={portal} onChange={(e) => setPortal(e.target.value)} placeholder="http://portal.tv:8080 أو الصق رابط QR هنا" dir="ltr"
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-xs text-white outline-none focus:border-[#f5c518]" />
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("username")} dir="ltr"
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-xs text-white outline-none focus:border-[#f5c518]" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("password")} type="password" dir="ltr"
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-xs text-white outline-none focus:border-[#f5c518]" />
        </div>
        <div className="mt-4 flex gap-2">
          <button
            disabled={!pastedQr && (!portal.startsWith("http") || !username || !password)}
            onClick={() => {
              // a pasted Xtream QR link (?x=...) fills everything at once
              const parsed = parseScan(portal);
              if (parsed && parsed.kind === "xtream") {
                onSave(parsed.profile);
                return;
              }
              onSave({ portal: portal.replace(/\/+$/, ""), username, password });
            }}
            className="flex-1 rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] py-2.5 text-xs font-black text-[#1a1400] disabled:opacity-40"
          >
            {t("save")}
          </button>
          <button onClick={onScan} className="flex items-center gap-2 rounded-xl border border-[#f5c518]/40 px-4 py-2.5 text-xs font-bold text-[#ffe9a3]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 20h1M14 20h1"/></svg>
            {t("scanQr")}
          </button>
          <button onClick={onClose} className="rounded-xl border border-white/15 px-4 py-2.5 text-xs text-white/60">
            {t("cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
