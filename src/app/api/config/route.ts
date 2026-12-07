import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** Public config: base URL embedded inside QR codes (admin can override). */
export async function GET(req: Request) {
  let baseUrl = "";
  try {
    const row = await db.select().from(settings).where(eq(settings.key, "base_url")).limit(1);
    baseUrl = row[0]?.value ?? "";
  } catch {
    /* db not ready yet */
  }
  if (!baseUrl) {
    try {
      baseUrl = new URL(req.url).origin;
    } catch {
      baseUrl = "";
    }
  }
  return NextResponse.json({ baseUrl: baseUrl.replace(/\/+$/, "") });
}
