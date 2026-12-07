import { NextResponse } from "next/server";
import { db } from "@/db";
import { activations } from "@/db/schema";
import { desc } from "drizzle-orm";
import { randomCode, requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rows = await db.select().from(activations).orderBy(desc(activations.createdAt));
  return NextResponse.json({ rows });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = (await req.json()) as {
      durationDays?: number;
      note?: string;
      xtreamSubId?: number | null;
      count?: number;
    };
    const count = Math.min(Math.max(body.count ?? 1, 1), 25);
    const durationDays = Math.min(Math.max(body.durationDays ?? 365, 1), 3650);
    const created: typeof activations.$inferSelect[] = [];
    for (let i = 0; i < count; i++) {
      const [row] = await db
        .insert(activations)
        .values({
          code: randomCode(),
          durationDays,
          note: body.note ?? null,
          xtreamSubId: body.xtreamSubId ?? null,
        })
        .returning();
      created.push(row);
    }
    return NextResponse.json({ rows: created });
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}
