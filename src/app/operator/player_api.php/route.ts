import { NextResponse } from "next/server";
import { db } from "@/db";
import { operatorChannels, operatorVod } from "@/db/schema";
import { asc } from "drizzle-orm";
import { authSub, ensureOperatorSeed } from "@/lib/operator";

export const dynamic = "force-dynamic";

/**
 * SADDAM OPERATOR — Xtream Codes compatible API.
 * Any IPTV app (including SADDAM itself) can connect with:
 *   portal  = https://your-site/operator
 *   user    = subscriber username
 *   pass    = subscriber password
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const username = sp.get("username") ?? "";
  const password = sp.get("password") ?? "";
  const action = sp.get("action") ?? "";

  await ensureOperatorSeed();
  const sub = await authSub(username, password);
  if (!sub) {
    return NextResponse.json({ user_info: { auth: 0 }, server_info: {} }, { status: 401 });
  }

  const origin = new URL(req.url).origin;
  const serverInfo = {
    url: `${origin}/operator`,
    port: "80",
    https_port: "443",
    server_protocol: origin.startsWith("https") ? "https" : "http",
    timezone: "Africa/Algiers",
  };
  const userInfo = {
    username: sub.username,
    password: sub.password,
    message: "SADDAM Operator",
    status: "Active",
    exp_date: sub.expiresAt ? String(Math.floor(sub.expiresAt.getTime() / 1000)) : null,
    is_trial: "0",
    max_connections: String(sub.maxConnections),
    active_cons: "0",
    created_at: String(Math.floor(sub.createdAt.getTime() / 1000)),
  };

  if (!action || action === "authenticate" || action === "get_user_info") {
    return NextResponse.json({ user_info: userInfo, server_info: serverInfo });
  }

  if (action === "get_live_categories") {
    const rows = await db.select().from(operatorChannels).orderBy(asc(operatorChannels.id));
    const groups = Array.from(new Set(rows.map((r) => r.groupId)));
    return NextResponse.json(groups.map((g) => ({ category_id: g, category_name: g })));
  }

  if (action === "get_live_streams") {
    const rows = await db.select().from(operatorChannels).orderBy(asc(operatorChannels.id));
    const cat = sp.get("cat_id");
    const list = cat ? rows.filter((r) => r.groupId === cat) : rows;
    return NextResponse.json(
      list.map((r) => ({
        num: r.id,
        name: r.name,
        stream_id: r.id,
        stream_icon: r.logoUrl,
        category_id: r.groupId,
        tv_archive: 0,
        epg_channel_id: null,
      }))
    );
  }

  if (action === "get_vod_categories") {
    return NextResponse.json([{ category_id: "vod", category_name: "أفلام SADDAM" }]);
  }

  if (action === "get_vod_streams") {
    const rows = await db.select().from(operatorVod).orderBy(asc(operatorVod.id));
    return NextResponse.json(
      rows.map((r) => ({
        num: r.id,
        name: r.name,
        stream_id: r.id,
        container_extension: r.containerExt,
        rating: r.rating ?? "0",
        cover: r.coverUrl,
        category_id: "vod",
      }))
    );
  }

  if (action === "get_series_categories" || action === "get_series") {
    return NextResponse.json([]);
  }

  return NextResponse.json([]);
}
