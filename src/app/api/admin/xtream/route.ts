import { NextResponse } from "next/server";
import { db } from "@/db";
import { xtreamSubs } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rows = await db.select().from(xtreamSubs).orderBy(desc(xtreamSubs.createdAt));
  return NextResponse.json({ rows });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = (await req.json()) as {
      label?: string;
      portalUrl?: string;
      username?: string;
      password?: string;
    };
    if (!body.portalUrl || !body.username || !body.password) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }
    const [row] = await db
      .insert(xtreamSubs)
      .values({
        label: body.label || "Xtream",
        portalUrl: body.portalUrl.replace(/\/+$/, ""),
        username: body.username,
        password: body.password,
      })
      .returning();
    return NextResponse.json({ row });
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isFinite(id)) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  await db.delete(xtreamSubs).where(eq(xtreamSubs.id, id));
  return NextResponse.json({ ok: true });
}
