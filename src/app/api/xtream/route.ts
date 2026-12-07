import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Server-side proxy for the Xtream Codes player_api.php so the browser
 * never fights CORS and credentials stay out of third-party origins.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const portal = (searchParams.get("portal") ?? "").replace(/\/+$/, "");
  const username = searchParams.get("username") ?? "";
  const password = searchParams.get("password") ?? "";
  const action = searchParams.get("action") ?? "";
  if (!portal || !username || !password || !action) {
    return NextResponse.json({ error: "missing_params" }, { status: 400 });
  }
  const allowed = new Set([
    "get_live_categories",
    "get_live_streams",
    "get_vod_categories",
    "get_vod_streams",
    "get_series_categories",
    "get_series",
    "get_series_info",
    "get_short_epg",
  ]);
  if (!allowed.has(action)) return NextResponse.json({ error: "bad_action" }, { status: 400 });

  const upstream = new URL(`${portal}/player_api.php`);
  upstream.searchParams.set("username", username);
  upstream.searchParams.set("password", password);
  upstream.searchParams.set("action", action);
  for (const key of ["cat_id", "vod_id", "series_id", "stream_id", "limit"]) {
    const v = searchParams.get(key);
    if (v) upstream.searchParams.set(key, v);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(upstream.toString(), { signal: controller.signal, cache: "no-store" });
    const text = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = { error: "bad_upstream", raw: text.slice(0, 200) };
      return NextResponse.json(json, { status: 502 });
    }
    return NextResponse.json(json, { headers: { "cache-control": "public, max-age=120" } });
  } catch (e) {
    return NextResponse.json({ error: "upstream_unreachable", detail: String(e) }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
