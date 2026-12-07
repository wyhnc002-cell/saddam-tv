import { NextResponse } from "next/server";
import { db } from "@/db";
import { activations, xtreamSubs } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Redeem an activation code (delivered as QR).
 * Body: { code, deviceName }
 * If the code was already redeemed BY THE SAME DEVICE it acts as a recharge
 * only when a brand-new code is supplied — used codes stay locked.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string; deviceName?: string };
    const code = (body.code ?? "").trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "missing_code" }, { status: 400 });

    const rows = await db.select().from(activations).where(eq(activations.code, code)).limit(1);
    const row = rows[0];
    if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (row.status === "active") {
      return NextResponse.json({ error: "already_used", device: row.deviceName }, { status: 409 });
    }

    const now = new Date();
    await db
      .update(activations)
      .set({ status: "active", redeemedAt: now, deviceName: body.deviceName ?? "web" })
      .where(eq(activations.id, row.id));

    let xtream: { portal: string; username: string; password: string; label: string } | null = null;
    if (row.xtreamSubId != null) {
      const subs = await db.select().from(xtreamSubs).where(eq(xtreamSubs.id, row.xtreamSubId)).limit(1);
      if (subs[0]) {
        xtream = {
          portal: subs[0].portalUrl,
          username: subs[0].username,
          password: subs[0].password,
          label: subs[0].label,
        };
      }
    }

    return NextResponse.json({
      ok: true,
      code: row.code,
      durationDays: row.durationDays,
      redeemedAt: now.getTime(),
      xtream,
    });
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}
