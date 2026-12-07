import { NextResponse } from "next/server";
import { ADMIN_COOKIE, getAdminHash, makeToken, sha256 } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { password } = (await req.json()) as { password?: string };
    if (!password) return NextResponse.json({ error: "missing_password" }, { status: 400 });
    const hash = await getAdminHash();
    if (sha256(password) !== hash) {
      return NextResponse.json({ error: "bad_password" }, { status: 401 });
    }
    const token = makeToken(hash);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
