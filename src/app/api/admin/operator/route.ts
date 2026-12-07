import { NextResponse } from "next/server";
import { db } from "@/db";
import { operatorChannels, operatorSubs, operatorVod } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureOperatorSeed, parseM3u, randomSubCreds } from "@/lib/operator";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureOperatorSeed();
  const [channels, vod, subs] = await Promise.all([
    db.select().from(operatorChannels).orderBy(asc(operatorChannels.id)),
    db.select().from(operatorVod).orderBy(asc(operatorVod.id)),
    db.select().from(operatorSubs).orderBy(asc(operatorSubs.id)),
  ]);
  return NextResponse.json({ channels, vod, subs });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = (await req.json()) as Record<string, any>;

    if (body.action === "addChannel") {
      if (!body.name || !body.sourceUrl) return NextResponse.json({ error: "missing_fields" }, { status: 400 });
      const [row] = await db
        .insert(operatorChannels)
        .values({
          name: body.name,
          sourceUrl: body.sourceUrl,
          logoUrl: body.logoUrl || null,
          groupId: body.groupId || "general",
        })
        .returning();
      return NextResponse.json({ row });
    }

    if (body.action === "importM3u") {
      const url = body.url;
      if (!/^https?:\/\//i.test(url)) return NextResponse.json({ error: "bad_url" }, { status: 400 });
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return NextResponse.json({ error: "fetch_failed", status: res.status }, { status: 502 });
      const text = await res.text();
      const parsed = parseM3u(text);
      if (parsed.length === 0) return NextResponse.json({ error: "empty_playlist" }, { status: 400 });
      let inserted = 0;
      for (const c of parsed) {
        await db.insert(operatorChannels).values(c);
        inserted++;
      }
      return NextResponse.json({ ok: true, inserted });
    }

    if (body.action === "addVod") {
      if (!body.name || !body.sourceUrl) return NextResponse.json({ error: "missing_fields" }, { status: 400 });
      const [row] = await db
        .insert(operatorVod)
        .values({
          name: body.name,
          sourceUrl: body.sourceUrl,
          coverUrl: body.coverUrl || null,
          rating: body.rating || null,
        })
        .returning();
      return NextResponse.json({ row });
    }

    if (body.action === "createSub") {
      const days = Math.min(Math.max(Number(body.days) || 365, 1), 3650);
      const creds = randomSubCreds();
      const [row] = await db
        .insert(operatorSubs)
        .values({
          username: creds.username,
          password: creds.password,
          label: body.label || "مشترك",
          expiresAt: new Date(Date.now() + days * 86400000),
        })
        .returning();
      return NextResponse.json({ row });
    }

    if (body.action === "delete") {
      const kind = body.kind;
      const id = Number(body.id);
      if (!Number.isFinite(id)) return NextResponse.json({ error: "missing_id" }, { status: 400 });
      if (kind === "channel") await db.delete(operatorChannels).where(eq(operatorChannels.id, id));
      else if (kind === "vod") await db.delete(operatorVod).where(eq(operatorVod.id, id));
      else if (kind === "sub") await db.delete(operatorSubs).where(eq(operatorSubs.id, id));
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "bad_action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}
