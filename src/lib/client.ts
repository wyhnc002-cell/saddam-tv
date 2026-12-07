export type XtreamProfile = {
  portal: string;
  username: string;
  password: string;
  label?: string;
};

export type Session = {
  code: string;
  redeemedAt: number;
  durationDays: number;
  expiresAt: number;
  device: string;
};

export type Prefs = {
  simpleHome: boolean;
  helpKeys: boolean;
};

const K_SESSION = "saddam_session";
const K_XTREAM = "saddam_xtream";
const PREFS = "saddam_prefs";
const FAVS = "saddam_favs";

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(K_SESSION);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}
export function saveSession(s: Session) {
  localStorage.setItem(K_SESSION, JSON.stringify(s));
}
export function clearSession() {
  localStorage.removeItem(K_SESSION);
}
export function loadProfile(): XtreamProfile | null {
  try {
    const raw = localStorage.getItem(K_XTREAM);
    return raw ? (JSON.parse(raw) as XtreamProfile) : null;
  } catch {
    return null;
  }
}
export function saveProfile(p: XtreamProfile) {
  localStorage.setItem(K_XTREAM, JSON.stringify(p));
}
export function clearProfile() {
  localStorage.removeItem(K_XTREAM);
}
export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS);
    const defaults: Prefs = { simpleHome: false, helpKeys: true };
    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<Prefs>) } : defaults;
  } catch {
    return { simpleHome: false, helpKeys: true };
  }
}
export function savePrefs(p: Prefs) {
  localStorage.setItem(PREFS, JSON.stringify(p));
}
export function loadFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAVS);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
export function saveFavs(f: string[]) {
  localStorage.setItem(FAVS, JSON.stringify(f));
}

export function detectDevice(): string {
  if (typeof navigator === "undefined") return "web";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("tv") || ua.includes("smarttv") || ua.includes("tizen") || ua.includes("webos")) return "tv";
  if (/android|iphone|ipad|mobile/.test(ua)) return "mobile";
  if (/ipad|tablet/.test(ua)) return "tablet";
  return "desktop";
}

export const APP_VERSION = "1.0.0";

export function proxyUrl(url: string) {
  return `/api/proxy?url=${encodeURIComponent(url)}`;
}

export function liveStreamUrl(p: XtreamProfile, streamId: number | string) {
  const base = p.portal.replace(/\/+$/, "");
  return `${base}/live/${encodeURIComponent(p.username)}/${encodeURIComponent(p.password)}/${streamId}.m3u8`;
}
export function movieStreamUrl(p: XtreamProfile, streamId: number | string, ext: string) {
  const base = p.portal.replace(/\/+$/, "");
  return `${base}/movie/${encodeURIComponent(p.username)}/${encodeURIComponent(p.password)}/${streamId}.${ext || "mp4"}`;
}
export function seriesStreamUrl(p: XtreamProfile, episodeId: number | string, ext: string) {
  const base = p.portal.replace(/\/+$/, "");
  return `${base}/series/${encodeURIComponent(p.username)}/${encodeURIComponent(p.password)}/${episodeId}.${ext || "mp4"}`;
}

export type XtreamAction =
  | "get_live_categories"
  | "get_live_streams"
  | "get_vod_categories"
  | "get_vod_streams"
  | "get_series_categories"
  | "get_series"
  | "get_series_info";

export async function xtreamApi(
  p: XtreamProfile,
  action: XtreamAction,
  extra: Record<string, string | number> = {}
): Promise<any> {
  const params = new URLSearchParams({
    action,
    portal: p.portal,
    username: p.username,
    password: p.password,
  });
  for (const [k, v] of Object.entries(extra)) params.set(k, String(v));
  const res = await fetch(`/api/xtream?${params.toString()}`);
  if (!res.ok) throw new Error(`xtream ${res.status}`);
  return res.json();
}

/* ---------- QR / deep-link helpers ---------- */

export type ScanResult =
  | { kind: "activation"; code: string; xtream?: XtreamProfile }
  | { kind: "xtream"; profile: XtreamProfile }
  | { kind: "code"; code: string }
  | null;

export function decodeXtreamParam(v: string): XtreamProfile | null {
  try {
    const bytes = Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const p = JSON.parse(json);
    if (p?.portal && p?.username && p?.password) {
      return { portal: p.portal, username: p.username, password: p.password, label: p.label };
    }
  } catch {
    /* not a valid payload */
  }
  return null;
}

export function encodeXtreamParam(p: XtreamProfile) {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  return btoa(String.fromCharCode(...bytes));
}

/**
 * Accepts: full site URL (?code=..&x=..), legacy JSON payloads, or a plain code.
 * QR codes now contain the PUBLIC SITE LINK so any camera app opens the website.
 */
export function parseScan(text: string): ScanResult {
  const t = text.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) {
    try {
      const u = new URL(t);
      const code = u.searchParams.get("code");
      const x = u.searchParams.get("x");
      const profile = x ? decodeXtreamParam(x) : null;
      if (code) return { kind: "activation", code: code.toUpperCase(), xtream: profile ?? undefined };
      if (profile) return { kind: "xtream", profile };
    } catch {
      return null;
    }
    return null;
  }
  try {
    const j = JSON.parse(t);
    if (j?.app === "SADDAM" && j?.type === "activation" && j?.code) {
      const profile = j.xtream?.portal
        ? { portal: j.xtream.portal, username: j.xtream.username, password: j.xtream.password, label: j.xtream.label }
        : undefined;
      return { kind: "activation", code: String(j.code).toUpperCase(), xtream: profile };
    }
    if (j?.portal && j?.username && j?.password) {
      return { kind: "xtream", profile: { portal: j.portal, username: j.username, password: j.password, label: j.label } };
    }
  } catch {
    /* plain code below */
  }
  const plain = t.toUpperCase();
  if (/^SDD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(plain)) return { kind: "code", code: plain };
  return null;
}

/** Redeem an activation code and persist session (+ optional bundled xtream). */
export async function redeemCode(
  code: string
): Promise<{ ok: true; session: Session; xtream: XtreamProfile | null } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/activate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, deviceName: detectDevice() }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error === "already_used" ? "already_used" : "not_found" };
    const now = Date.now();
    const prev = loadSession();
    const carry = prev && prev.expiresAt > now;
    const session: Session = {
      code: data.code,
      redeemedAt: data.redeemedAt,
      durationDays: (carry ? prev.durationDays : 0) + data.durationDays,
      expiresAt: (carry ? prev.expiresAt : now) + data.durationDays * 86400000,
      device: detectDevice(),
    };
    saveSession(session);
    const xtream: XtreamProfile | null = data.xtream
      ? { portal: data.xtream.portal, username: data.xtream.username, password: data.xtream.password, label: data.xtream.label }
      : null;
    if (xtream) saveProfile(xtream);
    return { ok: true, session, xtream };
  } catch {
    return { ok: false, error: "network" };
  }
}

export function maskCode(code: string) {
  return code.replace(/-/g, "").slice(0, 16) || code;
}

export function fmtDateTime(ts: number, lang: string) {
  return new Date(ts).toLocaleString(lang === "ar" ? "ar-DZ" : "fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysBetween(ts: number) {
  return Math.max(0, Math.ceil((ts - Date.now()) / 86400000));
}
