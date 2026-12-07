"use client";
import { useCallback, useEffect, useState } from "react";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { LogoMark } from "@/components/Logo";
import { QrCanvas } from "@/components/Qr";
import { encodeXtreamParam } from "@/lib/client";

type ActivationRow = {
  id: number;
  code: string;
  durationDays: number;
  status: string;
  deviceName: string | null;
  note: string | null;
  xtreamSubId: number | null;
  createdAt: string;
  redeemedAt: string | null;
};
type SubRow = { id: number; label: string; portalUrl: string; username: string; password: string; createdAt: string };

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

function AdminApp() {
  const { t, lang } = useI18n();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [tab, setTab] = useState<"activations" | "subs" | "operator" | "github" | "security">("activations");
  const [opChannels, setOpChannels] = useState<any[]>([]);
  const [opVod, setOpVod] = useState<any[]>([]);
  const [opSubs, setOpSubs] = useState<any[]>([]);
  const [m3uUrl, setM3uUrl] = useState("");
  const [chName, setChName] = useState("");
  const [chUrl, setChUrl] = useState("");
  const [chGroup, setChGroup] = useState("");
  const [vodName, setVodName] = useState("");
  const [vodUrl, setVodUrl] = useState("");
  const [subLabel, setSubLabel] = useState("");
  const [subDays, setSubDays] = useState(365);
  const [opMsg, setOpMsg] = useState<string | null>(null);
  const [activations, setActivations] = useState<ActivationRow[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [qr, setQr] = useState<{ title: string; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // activation form
  const [days, setDays] = useState(365);
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");
  const [linked, setLinked] = useState("");
  // sub form
  const [sLabel, setSLabel] = useState("");
  const [sPortal, setSPortal] = useState("http://");
  const [sUser, setSUser] = useState("");
  const [sPass, setSPass] = useState("");
  // github
  const [token, setToken] = useState("");
  const [ghUser, setGhUser] = useState<string | null>(null);
  const [repoName, setRepoName] = useState("saddam-tv");
  const [repoPrivate, setRepoPrivate] = useState(false);
  const [repoUrl, setRepoUrl] = useState<string | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);
  // security
  const [newPass, setNewPass] = useState("");
  const [secMsg, setSecMsg] = useState<string | null>(null);
  const [baseUrl, setBaseUrl] = useState("");
  const [baseSaved, setBaseSaved] = useState(false);

  const refresh = useCallback(async () => {
    const [a, s, o] = await Promise.all([
      fetch("/api/admin/activations").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/admin/xtream").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/admin/operator").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (a?.rows) setActivations(a.rows);
    if (s?.rows) setSubs(s.rows);
    if (o) {
      setOpChannels(o.channels ?? []);
      setOpVod(o.vod ?? []);
      setOpSubs(o.subs ?? []);
    }
  }, []);

  const opPost = async (payload: Record<string, any>) => {
    setOpMsg(null);
    const res = await fetch("/api/admin/operator", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setOpMsg(res.ok ? (data.inserted ? `+${data.inserted}` : t("saved")) : String(data.error ?? res.status));
    if (res.ok) void refresh();
  };

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/activations");
      setAuthed(res.ok);
      if (res.ok) {
        void refresh();
        fetch("/api/admin/settings")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.baseUrl) setBaseUrl(d.baseUrl);
          })
          .catch(() => {});
      }
    })();
  }, [refresh]);

  const saveBase = async () => {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ baseUrl }),
    });
    if (res.ok) {
      setBaseSaved(true);
      setTimeout(() => setBaseSaved(false), 1500);
    }
  };

  const doCopy = (key: string, text: string) => {
    copy(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1200);
  };

  const login = async () => {
    setLoginError(false);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAuthed(true);
      void refresh();
    } else setLoginError(true);
  };

  const logout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
  };

  const createActivations = async () => {
    const res = await fetch("/api/admin/activations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ durationDays: days, count, note: note || undefined, xtreamSubId: linked ? Number(linked) : null }),
    });
    if (res.ok) {
      setNote("");
      void refresh();
    }
  };

  const createSub = async () => {
    const res = await fetch("/api/admin/xtream", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ label: sLabel || "Xtream", portalUrl: sPortal, username: sUser, password: sPass }),
    });
    if (res.ok) {
      setSLabel("");
      setSUser("");
      setSPass("");
      void refresh();
    }
  };

  const deleteSub = async (id: number) => {
    await fetch(`/api/admin/xtream?id=${id}`, { method: "DELETE" });
    void refresh();
  };

  // QR codes now contain the PUBLIC SITE LINK: scanning opens the website
  // which auto-redeems the code (and auto-configures Xtream when bundled).
  const siteBase = () =>
    (baseUrl || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  const activationPayload = (row: ActivationRow) => {
    const sub = row.xtreamSubId != null ? subs.find((s) => s.id === row.xtreamSubId) : undefined;
    const x = sub
      ? `&x=${encodeXtreamParam({ portal: sub.portalUrl, username: sub.username, password: sub.password, label: sub.label })}`
      : "";
    return `${siteBase()}/?code=${row.code}${x}`;
  };
  const subPayload = (row: SubRow) =>
    `${siteBase()}/?x=${encodeXtreamParam({ portal: row.portalUrl, username: row.username, password: row.password, label: row.label })}`;

  const ghVerify = async () => {
    setGhError(null);
    const res = await fetch("/api/github", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "verify", token }),
    });
    const data = await res.json();
    if (res.ok) {
      setGhUser(data.login);
      sessionStorage.setItem("saddam_gh_token", token);
      // persist server-side so the push script & API can use it without re-pasting
      await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ githubToken: token }),
      }).catch(() => {});
    } else setGhError(String(data.error ?? res.status));
  };
  const ghCreate = async () => {
    setGhError(null);
    const res = await fetch("/api/github", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "createRepo", token, name: repoName, isPrivate: repoPrivate }),
    });
    const data = await res.json();
    if (res.ok) setRepoUrl(data.repo.clone_url);
    else setGhError(String(data.error ?? res.status));
  };

  const changePass = async () => {
    setSecMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ newPassword: newPass }),
    });
    setSecMsg(res.ok ? t("saved") : t("error"));
    if (res.ok) setNewPass("");
  };

  if (authed === null) {
    return <div className="grid min-h-dvh place-items-center bg-[#05080f]"><div className="h-10 w-10 animate-spin rounded-full border-2 border-[#f5c518]/30 border-t-[#f5c518]" /></div>;
  }

  if (!authed) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#05080f] p-6">
        <div className="w-full max-w-sm rounded-2xl border border-[#f5c518]/25 bg-[#0b1220] p-6">
          <div className="mb-5 flex flex-col items-center gap-3">
            <LogoMark size={64} />
            <h1 className="text-lg font-black text-white">{t("adminLogin")}</h1>
            <p className="text-center text-[11px] text-white/50">{t("adminDesc")}</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder={t("password")}
            dir="ltr"
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-[#f5c518]"
          />
          {loginError && <p className="mt-2 text-xs text-red-400">{t("invalidCode")}</p>}
          <button onClick={login} className="mt-4 w-full rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] py-3 text-sm font-black text-[#1a1400]">
            {t("login")}
          </button>
          <p className="mt-4 text-center text-[10px] text-white/30" dir="ltr">default: SADDAM-ADMIN</p>
          <a href="/" className="mt-2 block text-center text-[11px] text-white/40 hover:text-[#f5c518]">← SADDAM TV</a>
        </div>
      </div>
    );
  }

  const inputCls = "w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs text-white outline-none focus:border-[#f5c518]";
  const btnGold = "rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-5 py-2.5 text-xs font-black text-[#1a1400] transition hover:brightness-110 disabled:opacity-40";

  return (
    <div className="min-h-dvh bg-[#05080f] text-white">
      <header className="flex items-center gap-3 border-b border-white/10 bg-[#0b1220] px-5 py-3">
        <LogoMark size={38} />
        <div>
          <p className="text-sm font-black">SADDAM <span className="text-[#f5c518]">ADMIN</span></p>
          <p className="text-[10px] text-white/40">{t("adminDesc")}</p>
        </div>
        <nav className="ms-auto flex gap-1 rounded-full border border-white/10 p-1">
          {([
            ["activations", t("activations")],
            ["subs", t("subscriptions")],
            ["operator", t("opTab")],
            ["github", t("github")],
            ["security", t("security")],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-1.5 text-[11px] font-bold transition ${tab === k ? "bg-[#f5c518] text-[#1a1400]" : "text-white/60 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <button onClick={logout} className="rounded-full border border-white/15 px-4 py-1.5 text-[11px] text-white/60 hover:border-red-400 hover:text-red-300">
          {t("logoutAdmin")}
        </button>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-5">
        <section className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-[#ffe9a3]">{t("siteUrl")}</p>
              <p className="text-[10px] leading-relaxed text-white/45">{t("siteUrlDesc")}</p>
            </div>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={typeof window !== "undefined" ? window.location.origin : "https://..."}
              dir="ltr"
              className="w-64 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs text-white outline-none focus:border-[#f5c518]"
            />
            <button onClick={saveBase} className="rounded-xl bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-5 py-2.5 text-xs font-black text-[#1a1400] transition hover:brightness-110">
              {t("save")}
            </button>
            {baseSaved && <span className="text-[10px] font-bold text-[#86efac]">{t("saved")}</span>}
          </div>
        </section>

        {tab === "activations" && (
          <>
            <section className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
              <h2 className="mb-4 text-sm font-black text-[#ffe9a3]">{t("create")} — {t("activations")}</h2>
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-[10px] text-white/50">
                  {t("duration")}
                  <input type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${inputCls} mt-1`} />
                </label>
                <label className="text-[10px] text-white/50">
                  {t("count")}
                  <input type="number" min={1} max={25} value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${inputCls} mt-1`} />
                </label>
                <label className="text-[10px] text-white/50">
                  {t("note")}
                  <input value={note} onChange={(e) => setNote(e.target.value)} className={`${inputCls} mt-1`} />
                </label>
                <label className="text-[10px] text-white/50">
                  {t("linkedSub")}
                  <select value={linked} onChange={(e) => setLinked(e.target.value)} className={`${inputCls} mt-1`}>
                    <option value="">{t("none")}</option>
                    {subs.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <button onClick={createActivations} className={`${btnGold} mt-4`}>{t("create")}</button>
            </section>

            <section className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0d1730]/70">
              <table className="w-full min-w-[720px] text-start text-xs">
                <thead className="border-b border-white/10 text-[10px] uppercase tracking-wider text-white/40">
                  <tr>
                    <th className="px-4 py-3 text-start">{t("code")}</th>
                    <th className="px-4 py-3 text-start">{t("status")}</th>
                    <th className="px-4 py-3 text-start">{t("duration")}</th>
                    <th className="px-4 py-3 text-start">{t("device")}</th>
                    <th className="px-4 py-3 text-start">{t("createdAt")}</th>
                    <th className="px-4 py-3 text-end">QR</th>
                  </tr>
                </thead>
                <tbody>
                  {activations.map((row) => (
                    <tr key={row.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="px-4 py-3 font-mono font-bold text-[#ffe9a3]" dir="ltr">{row.code}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${row.status === "active" ? "bg-[#22c55e]/15 text-[#22c55e]" : "bg-white/10 text-white/60"}`}>
                          {row.status === "active" ? t("activeSub") : t("unused")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white/70">{row.durationDays} {t("days")}</td>
                      <td className="px-4 py-3 text-white/70">{row.deviceName ?? "—"}</td>
                      <td className="px-4 py-3 text-white/50">{new Date(row.createdAt).toLocaleDateString(lang === "ar" ? "ar-DZ" : "fr-FR")}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setQr({ title: row.code, text: activationPayload(row) })} className="rounded-lg border border-[#f5c518]/40 px-2.5 py-1 text-[10px] font-bold text-[#ffe9a3] hover:bg-[#f5c518]/10">
                            {t("qr")}
                          </button>
                          <button onClick={() => doCopy(row.code, row.code)} className="rounded-lg border border-white/15 px-2.5 py-1 text-[10px] text-white/60 hover:border-white/40">
                            {copied === row.code ? t("copied") : t("copy")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {activations.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-white/40">{t("noData")}</td></tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        )}

        {tab === "subs" && (
          <>
            <section className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
              <h2 className="mb-4 text-sm font-black text-[#ffe9a3]">{t("create")} — {t("subscriptions")}</h2>
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-[10px] text-white/50">{t("label")}<input value={sLabel} onChange={(e) => setSLabel(e.target.value)} className={`${inputCls} mt-1`} /></label>
                <label className="text-[10px] text-white/50">{t("portal")}<input value={sPortal} onChange={(e) => setSPortal(e.target.value)} dir="ltr" className={`${inputCls} mt-1`} /></label>
                <label className="text-[10px] text-white/50">{t("username")}<input value={sUser} onChange={(e) => setSUser(e.target.value)} dir="ltr" className={`${inputCls} mt-1`} /></label>
                <label className="text-[10px] text-white/50">{t("password")}<input value={sPass} onChange={(e) => setSPass(e.target.value)} dir="ltr" className={`${inputCls} mt-1`} /></label>
              </div>
              <button onClick={createSub} disabled={!sPortal.startsWith("http") || !sUser || !sPass} className={`${btnGold} mt-4`}>{t("create")}</button>
            </section>

            <section className="grid gap-3 sm:grid-cols-2">
              {subs.map((row) => (
                <div key={row.id} className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#22c55e]/15 text-[#22c55e]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l5 5L20 7"/></svg>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black">{row.label}</p>
                      <p className="truncate text-[10px] text-white/45" dir="ltr">{row.portalUrl} · {row.username}</p>
                    </div>
                    <button onClick={() => deleteSub(row.id)} className="rounded-lg border border-red-500/30 px-2.5 py-1 text-[10px] text-red-300 hover:bg-red-500/10">{t("delete")}</button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setQr({ title: row.label, text: subPayload(row) })} className="flex-1 rounded-xl border border-[#f5c518]/40 py-2 text-[11px] font-bold text-[#ffe9a3] hover:bg-[#f5c518]/10">
                      {t("qr")}
                    </button>
                    <button onClick={() => doCopy(`sub${row.id}`, subPayload(row))} className="flex-1 rounded-xl border border-white/15 py-2 text-[11px] text-white/60 hover:border-white/40">
                      {copied === `sub${row.id}` ? t("copied") : t("copy")} JSON
                    </button>
                  </div>
                </div>
              ))}
              {subs.length === 0 && <p className="col-span-2 py-8 text-center text-sm text-white/40">{t("noData")}</p>}
            </section>
          </>
        )}

        {tab === "operator" && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-[#f5c518]/30 bg-gradient-to-r from-[#f5c518]/15 to-transparent p-5">
              <h2 className="text-sm font-black text-[#ffe9a3]">{t("opTab")} — {t("opDesc")}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code dir="ltr" className="rounded-lg bg-black/50 px-3 py-2 text-xs text-[#8ee38e]">
                  {siteBase()}/operator
                </code>
                <button onClick={() => doCopy("opurl", `${siteBase()}/operator`)} className="rounded-lg border border-white/15 px-3 py-2 text-[10px] text-white/60 hover:border-white/40">
                  {copied === "opurl" ? t("copied") : t("copy")}
                </button>
                <span className="text-[10px] text-white/50">{t("opPortalHint")}</span>
              </div>
            </div>

            {/* subscribers */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-black text-[#ffe9a3]">{t("subsList")} ({opSubs.length})</h3>
                <div className="ms-auto flex gap-2">
                  <input value={subLabel} onChange={(e) => setSubLabel(e.target.value)} placeholder={t("label")} className={`${inputCls} w-32`} />
                  <input type="number" min={1} value={subDays} onChange={(e) => setSubDays(Number(e.target.value))} className={`${inputCls} w-20`} />
                  <button onClick={() => opPost({ action: "createSub", label: subLabel, days: subDays })} className={btnGold}>
                    {t("createSub")}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {opSubs.map((s: any) => (
                  <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                    <span className="font-mono text-xs font-bold text-[#8ee38e]" dir="ltr">{s.username}</span>
                    <span className="font-mono text-xs text-white/50" dir="ltr">{s.password}</span>
                    <span className="text-[10px] text-white/40">
                      {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString(lang === "ar" ? "ar-DZ" : "fr-FR") : "∞"}
                    </span>
                    <div className="ms-auto flex gap-1">
                      <button
                        onClick={() =>
                          setQr({
                            title: s.username,
                            text: `${siteBase()}/?x=${encodeXtreamParam({
                              portal: `${siteBase()}/operator`,
                              username: s.username,
                              password: s.password,
                              label: s.label ?? "SADDAM Operator",
                            })}`,
                          })
                        }
                        className="rounded-lg border border-[#f5c518]/40 px-2.5 py-1 text-[10px] font-bold text-[#ffe9a3] hover:bg-[#f5c518]/10"
                      >
                        {t("qr")}
                      </button>
                      <button
                        onClick={() =>
                          doCopy(
                            `subop${s.id}`,
                            `${siteBase()}/?x=${encodeXtreamParam({
                              portal: `${siteBase()}/operator`,
                              username: s.username,
                              password: s.password,
                              label: s.label ?? "SADDAM Operator",
                            })}`
                          )
                        }
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[10px] text-white/60 hover:border-white/40"
                      >
                        {copied === `subop${s.id}` ? t("copied") : t("copy")}
                      </button>
                      <button onClick={() => opPost({ action: "delete", kind: "sub", id: s.id })} className="rounded-lg border border-red-500/30 px-2.5 py-1 text-[10px] text-red-300 hover:bg-red-500/10">
                        {t("delete")}
                      </button>
                    </div>
                  </div>
                ))}
                {opSubs.length === 0 && <p className="py-4 text-center text-xs text-white/40">{t("noData")}</p>}
              </div>
            </div>

            {/* channels */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
              <h3 className="mb-3 text-xs font-black text-[#ffe9a3]">{t("chansList")} ({opChannels.length})</h3>
              <div className="flex flex-wrap gap-2">
                <input value={m3uUrl} onChange={(e) => setM3uUrl(e.target.value)} placeholder="https://.../playlist.m3u" dir="ltr" className={`${inputCls} min-w-52 flex-1`} />
                <button onClick={() => opPost({ action: "importM3u", url: m3uUrl })} className={btnGold}>
                  {t("importM3u")}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <input value={chName} onChange={(e) => setChName(e.target.value)} placeholder={t("channelName")} className={`${inputCls} w-40`} />
                <input value={chUrl} onChange={(e) => setChUrl(e.target.value)} placeholder={t("channelUrl")} dir="ltr" className={`${inputCls} min-w-48 flex-1`} />
                <input value={chGroup} onChange={(e) => setChGroup(e.target.value)} placeholder={t("channelGroup")} className={`${inputCls} w-28`} />
                <button
                  onClick={() => opPost({ action: "addChannel", name: chName, sourceUrl: chUrl, groupId: chGroup || "general" })}
                  disabled={!chName || !chUrl.startsWith("http")}
                  className={btnGold}
                >
                  {t("addChannel")}
                </button>
              </div>
              <div className="scroll-y mt-3 max-h-56 space-y-1 overflow-y-auto pe-1">
                {opChannels.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-2 rounded-lg bg-black/30 px-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-white/80">{c.name}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-white/50">{c.groupId}</span>
                    <button onClick={() => opPost({ action: "delete", kind: "channel", id: c.id })} className="text-[10px] text-red-300 hover:underline">
                      {t("delete")}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* vod */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
              <h3 className="mb-3 text-xs font-black text-[#ffe9a3]">{t("vodList")} ({opVod.length})</h3>
              <div className="flex flex-wrap gap-2">
                <input value={vodName} onChange={(e) => setVodName(e.target.value)} placeholder={t("vodName")} className={`${inputCls} w-40`} />
                <input value={vodUrl} onChange={(e) => setVodUrl(e.target.value)} placeholder={t("vodUrl")} dir="ltr" className={`${inputCls} min-w-48 flex-1`} />
                <button
                  onClick={() => opPost({ action: "addVod", name: vodName, sourceUrl: vodUrl })}
                  disabled={!vodName || !vodUrl.startsWith("http")}
                  className={btnGold}
                >
                  {t("addVod")}
                </button>
              </div>
              <div className="scroll-y mt-3 max-h-40 space-y-1 overflow-y-auto pe-1">
                {opVod.map((v: any) => (
                  <div key={v.id} className="flex items-center gap-2 rounded-lg bg-black/30 px-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-white/80">{v.name}</span>
                    <button onClick={() => opPost({ action: "delete", kind: "vod", id: v.id })} className="text-[10px] text-red-300 hover:underline">
                      {t("delete")}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {opMsg && <p className="rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#86efac]">{opMsg}</p>}
          </section>
        )}

        {tab === "github" && (
          <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
            <h2 className="text-sm font-black text-[#ffe9a3]">{t("github")} — {t("githubDesc")}</h2>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={t("tokenPh")}
                dir="ltr"
                className={inputCls}
              />
              <button onClick={ghVerify} className={btnGold}>{t("verify")}</button>
            </div>
            {ghUser && (
              <>
                <p className="rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#86efac]" dir="ltr">
                  {t("connectedAs")}: {ghUser} · {t("tokenSaved")}
                </p>
                <div className="rounded-lg border border-[#f5c518]/30 bg-black/40 p-3 text-[11px] leading-relaxed text-white/65">
                  <p dir="ltr" className="font-mono text-[#8ee38e]">bash scripts/push-github.sh</p>
                  <p className="mt-1">{t("pushDesc")}</p>
                </div>
              </>
            )}
            {ghError && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300" dir="ltr">{ghError}</p>}

            <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <input value={repoName} onChange={(e) => setRepoName(e.target.value)} placeholder={t("repoName")} dir="ltr" className={inputCls} />
              <label className="flex items-center gap-2 text-xs text-white/70">
                <input type="checkbox" checked={repoPrivate} onChange={(e) => setRepoPrivate(e.target.checked)} className="accent-[#f5c518]" />
                {t("privateRepo")}
              </label>
              <button onClick={ghCreate} disabled={!ghUser} className={btnGold}>{t("createRepo")}</button>
            </div>

            {repoUrl && (
              <div className="space-y-3 rounded-xl border border-[#f5c518]/30 bg-black/40 p-4">
                <p className="text-xs font-bold text-[#ffe9a3]" dir="ltr">{repoUrl}</p>
                <p className="text-[10px] font-black uppercase tracking-wider text-white/40">{t("commands")}</p>
                <pre dir="ltr" className="scroll-x overflow-x-auto rounded-lg bg-black/60 p-3 text-[11px] leading-relaxed text-[#8ee38e]">
{`git init
git add .
git commit -m "SADDAM TV v1.0.0"
git branch -M main
git remote add origin ${repoUrl}
git push -u origin main`}
                </pre>
                <button onClick={() => doCopy("cmds", `git init\ngit add .\ngit commit -m "SADDAM TV"\ngit branch -M main\ngit remote add origin ${repoUrl}\ngit push -u origin main`)} className="rounded-lg border border-white/15 px-3 py-1.5 text-[10px] text-white/60 hover:border-white/40">
                  {copied === "cmds" ? t("copied") : t("copy")}
                </button>
                <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-[11px] leading-relaxed text-white/60">
                  <p className="mb-1 font-black text-white/80">{t("deployGuide")}</p>
                  <p dir="ltr">1. vercel.com → New Project → import {repoName}</p>
                  <p dir="ltr">2. Environment variable: DATABASE_URL = postgres://...</p>
                  <p dir="ltr">3. Deploy → then run: npx drizzle-kit push</p>
                  <p>4. {t("installApp")}: PWA → {`"Add to Home screen"`}</p>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === "security" && (
          <section className="max-w-md space-y-3 rounded-2xl border border-white/10 bg-[#0d1730]/70 p-5">
            <h2 className="text-sm font-black text-[#ffe9a3]">{t("changePass")}</h2>
            <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder={t("newPassword")} dir="ltr" className={inputCls} />
            <button onClick={changePass} disabled={newPass.length < 6} className={btnGold}>{t("save")}</button>
            {secMsg && <p className="text-xs text-[#86efac]">{secMsg}</p>}
          </section>
        )}
      </main>

      {qr && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/85 p-4" onClick={() => setQr(null)}>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#f5c518]/30 bg-[#0b1220] p-6" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-black text-[#ffe9a3]" dir="ltr">{qr.title}</p>
            <QrCanvas text={qr.text} size={240} />
            <button onClick={() => doCopy(qr.title, qr.text)} className="rounded-xl border border-white/15 px-4 py-2 text-xs text-white/60 hover:border-white/40">
              {copied === qr.title ? t("copied") : t("copy")}
            </button>
            <button onClick={() => setQr(null)} className="text-xs text-white/40 hover:text-white">{t("close")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <I18nProvider>
      <AdminApp />
    </I18nProvider>
  );
}
