import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getAdminHash, requireAdmin, sha256 } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rows = await db.select().from(settings);
  const get = (k: string) => rows.find((r) => r.key === k)?.value ?? "";
  return NextResponse.json({
    baseUrl: get("base_url"),
    hasToken: Boolean(get("github_token")),
  });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { newPassword?: string; baseUrl?: string; githubToken?: string };

  if (body.newPassword !== undefined) {
    if (body.newPassword.length < 6) return NextResponse.json({ error: "weak_password" }, { status: 400 });
    await db
      .insert(settings)
      .values({ key: "admin_pass_hash", value: sha256(body.newPassword) })
      .onConflictDoUpdate({ target: settings.key, set: { value: sha256(body.newPassword) } });
  }
  if (body.baseUrl !== undefined) {
    const clean = body.baseUrl.trim().replace(/\/+$/, "");
    if (clean && !/^https?:\/\//i.test(clean)) return NextResponse.json({ error: "bad_url" }, { status: 400 });
    await db
      .insert(settings)
      .values({ key: "base_url", value: clean })
      .onConflictDoUpdate({ target: settings.key, set: { value: clean } });
  }
  if (body.githubToken !== undefined) {
    const token = body.githubToken.trim();
    await db
      .insert(settings)
      .values({ key: "github_token", value: token })
      .onConflictDoUpdate({ target: settings.key, set: { value: token } });
  }
  void getAdminHash;
  return NextResponse.json({ ok: true });
}
