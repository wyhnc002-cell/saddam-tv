import { NextResponse } from "next/server";
import { db } from "@/db";
import { operatorChannels } from "@/db/schema";
import { eq } from "drizzle-orm";
import { authSub, ensureOperatorSeed, pipeSource } from "@/lib/operator";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ user: string; pass: string; file: string }> }
) {
  const { user, pass, file } = await ctx.params;
  await ensureOperatorSeed();
  const sub = await authSub(decodeURIComponent(user), decodeURIComponent(pass));
  if (!sub) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const id = Number(file.replace(/\.[a-z0-9]+$/i, ""));
  if (!Number.isFinite(id)) return NextResponse.json({ error: "bad_id" }, { status: 400 });
  const rows = await db.select().from(operatorChannels).where(eq(operatorChannels.id, id)).limit(1);
  const channel = rows[0];
  if (!channel) return NextResponse.json({ error: "not_found" }, { status: 404 });

  try {
    return await pipeSource(channel.sourceUrl, req);
  } catch (e) {
    return NextResponse.json({ error: "pipe_failed", detail: String(e) }, { status: 502 });
  }
}
