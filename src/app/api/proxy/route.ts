import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function resolve(base: string, part: string) {
  try {
    return new URL(part, base).href;
  } catch {
    return part;
  }
}

function toProxy(url: string) {
  return `/api/proxy?url=${encodeURIComponent(url)}`;
}

function rewritePlaylist(text: string, base: string) {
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
 * Universal media proxy: HLS playlists (rewritten), TS segments,
 * posters/logos and MP4 movies (with HTTP Range pass-through).
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");
  if (!url || !/^https?:\/\//i.test(url)) {
    return NextResponse.json({ error: "bad_url" }, { status: 400 });
  }

  const headers: Record<string, string> = {
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  };
  const range = req.headers.get("range");
  if (range) headers.range = range;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const upstream = await fetch(url, { headers, signal: controller.signal, cache: "no-store", redirect: "follow" });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: "upstream", status: upstream.status }, { status: 502 });
    }
    const ctype = (upstream.headers.get("content-type") ?? "").toLowerCase();

    if (ctype.includes("mpegurl") || ctype.includes("x-mpegurl")) {
      const text = await upstream.text();
      const body = text.startsWith("#EXT") ? rewritePlaylist(text, url) : text;
      return new Response(body, {
        status: 200,
        headers: {
          "content-type": "application/vnd.apple.mpegurl; charset=utf-8",
          "cache-control": "no-store",
          "access-control-allow-origin": "*",
        },
      });
    }

    const outHeaders = new Headers();
    outHeaders.set("content-type", ctype || "application/octet-stream");
    outHeaders.set("accept-ranges", "bytes");
    outHeaders.set("cache-control", ctype.startsWith("image/") ? "public, max-age=86400" : "no-store");
    outHeaders.set("access-control-allow-origin", "*");
    const cl = upstream.headers.get("content-length");
    if (cl) outHeaders.set("content-length", cl);
    const cr = upstream.headers.get("content-range");
    if (cr) outHeaders.set("content-range", cr);

    return new Response(upstream.body, { status: upstream.status === 206 ? 206 : 200, headers: outHeaders });
  } catch (e) {
    return NextResponse.json({ error: "proxy_failed", detail: String(e) }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
