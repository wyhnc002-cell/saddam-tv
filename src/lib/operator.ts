import { db } from "@/db";
import { operatorChannels, operatorSubs, operatorVod } from "@/db/schema";
import { eq } from "drizzle-orm";

export type OperatorSub = typeof operatorSubs.$inferSelect;

/** Xtream-style subscriber authentication (username + password + expiry). */
export async function authSub(username: string, password: string): Promise<OperatorSub | null> {
  if (!username || !password) return null;
  const rows = await db.select().from(operatorSubs).where(eq(operatorSubs.username, username)).limit(1);
  const sub = rows[0];
  if (!sub || sub.password !== password) return null;
  if (sub.status !== "active") return null;
  if (sub.expiresAt && sub.expiresAt.getTime() < Date.now()) return null;
  return sub;
}

const SEED_CHANNELS = [
  { name: "SADDAM Demo 1 · Big Buck Bunny HLS", sourceUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", groupId: "demo", logoUrl: null },
  { name: "SADDAM Demo 2 · Tears of Steel", sourceUrl: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8", groupId: "demo", logoUrl: null },
  { name: "Al Jazeera Arabic (عام)", sourceUrl: "https://live-hls-web-aja.getaj.net/AJA/index.m3u8", groupId: "news", logoUrl: null },
  { name: "Al Jazeera Mubasher (عام)", sourceUrl: "https://live-hls-web-ajm.getaj.net/AJM/index.m3u8", groupId: "news", logoUrl: null },
  { name: "France 24 Arabic (عام)", sourceUrl: "https://static.france24.com/live/F24_AR_HI_HLS/live_web.m3u8", groupId: "news", logoUrl: null },
  { name: "DW Arabic (عام)", sourceUrl: "https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104.m3u8", groupId: "news", logoUrl: null },
];

const SEED_VOD = [
  {
    name: "Big Buck Bunny (تجريبي)",
    sourceUrl: "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/1080/Big_Buck_Bunny_1080_10s_1MB.mp4",
    coverUrl: null,
    containerExt: "mp4",
    rating: "7.0",
  },
  {
    name: "Sintel (تجريبي)",
    sourceUrl: "https://test-videos.co.uk/vids/sintel/mp4/h264/1080/Sintel_1080_10s_1MB.mp4",
    coverUrl: null,
    containerExt: "mp4",
    rating: "6.5",
  },
];

/** First-run seed: demo channels, demo movies and one subscriber. */
export async function ensureOperatorSeed() {
  try {
    const [ch, vd, sb] = await Promise.all([
      db.select({ id: operatorChannels.id }).from(operatorChannels).limit(1),
      db.select({ id: operatorVod.id }).from(operatorVod).limit(1),
      db.select({ id: operatorSubs.id }).from(operatorSubs).limit(1),
    ]);
    if (ch.length === 0) {
      for (const c of SEED_CHANNELS) {
        await db.insert(operatorChannels).values(c);
      }
    }
    if (vd.length === 0) {
      for (const v of SEED_VOD) {
        await db.insert(operatorVod).values(v);
      }
    }
    if (sb.length === 0) {
      await db.insert(operatorSubs).values({
        username: "saddam",
        password: "saddam2026",
        label: "مشترك تجريبي",
        expiresAt: new Date(Date.now() + 365 * 86400000),
      });
    }
  } catch {
    /* tables may not exist yet on a fresh deploy */
  }
}

/* ---------- HLS rewriting (reuse the universal media proxy) ---------- */

function toProxy(url: string) {
  return `/api/proxy?url=${encodeURIComponent(url)}`;
}
function resolve(base: string, part: string) {
  try {
    return new URL(part, base).href;
  } catch {
    return part;
  }
}
export function rewritePlaylist(text: string, base: string) {
  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        if (/URI="[^"]+"/.test(trimmed)) {
          return trimmed.replace(/URI="([^"]+)"/g, (_m, u: string) => `URI="${toProxy(resolve(base, u))}"`);
        }
        return line;
      }
      return toProxy(resolve(base, trimmed));
    })
    .join("\n");
}

/**
 * Fetch an upstream stream/movie and pipe it to the client.
 * HLS playlists are rewritten so segments keep flowing through our proxy.
 */
export async function pipeSource(url: string, req: Request): Promise<Response> {
  const headers: Record<string, string> = {
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  };
  const range = req.headers.get("range");
  if (range) headers.range = range;

  const upstream = await fetch(url, { headers, cache: "no-store", redirect: "follow" });
  if (!upstream.ok && upstream.status !== 206) {
    return new Response(JSON.stringify({ error: "upstream", status: upstream.status }), { status: 502 });
  }
  const ctype = (upstream.headers.get("content-type") ?? "").toLowerCase();
  if (ctype.includes("mpegurl") || ctype.includes("x-mpegurl")) {
    const text = await upstream.text();
    const body = text.startsWith("#EXT") ? rewritePlaylist(text, url) : text;
    return new Response(body, {
      headers: {
        "content-type": "application/vnd.apple.mpegurl; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      },
    });
  }
  const out = new Headers();
  out.set("content-type", ctype || "application/octet-stream");
  out.set("accept-ranges", "bytes");
  out.set("access-control-allow-origin", "*");
  out.set("cache-control", "no-store");
  const cl = upstream.headers.get("content-length");
  if (cl) out.set("content-length", cl);
  const cr = upstream.headers.get("content-range");
  if (cr) out.set("content-range", cr);
  return new Response(upstream.body, { status: upstream.status === 206 ? 206 : 200, headers: out });
}

export function randomSubCreds() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const block = (n: number) =>
    Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return { username: `sad${block(6)}`, password: `${block(5)}${block(5)}` };
}

/** Parse an M3U playlist into channel rows. */
export function parseM3u(text: string): { name: string; logoUrl: string | null; groupId: string; sourceUrl: string }[] {
  const lines = text.split(/\r?\n/);
  const out: { name: string; logoUrl: string | null; groupId: string; sourceUrl: string }[] = [];
  let pending: { name: string; logoUrl: string | null; groupId: string } | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTINF")) {
      const logo = /tvg-logo="([^"]*)"/.exec(line)?.[1] || null;
      const group = /group-title="([^"]*)"/.exec(line)?.[1] || "general";
      const name = line.split(",").slice(1).join(",").trim() || "channel";
      pending = { name, logoUrl: logo, groupId: group || "general" };
    } else if (!line.startsWith("#")) {
      if (pending) {
        out.push({ ...pending, sourceUrl: line });
        pending = null;
      } else {
        out.push({ name: `channel-${out.length + 1}`, logoUrl: null, groupId: "general", sourceUrl: line });
      }
      if (out.length >= 800) break;
    }
  }
  return out;
}
