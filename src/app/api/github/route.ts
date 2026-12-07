import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * GitHub linking helper (runs with the OWNER's token, sent from the admin
 * console only). Actions: verify | createRepo
 */
export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = (await req.json()) as {
      action?: "verify" | "createRepo";
      token?: string;
      name?: string;
      isPrivate?: boolean;
    };
    let token = (body.token ?? "").trim();
    if (!token) token = (process.env.GITHUB_TOKEN ?? "").trim();
    if (!token) {
      const { db } = await import("@/db");
      const { settings } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");
      const row = await db.select().from(settings).where(eq(settings.key, "github_token")).limit(1);
      token = row[0]?.value ?? "";
    }
    if (!token) return NextResponse.json({ error: "missing_token" }, { status: 400 });

    if (body.action === "verify") {
      const res = await fetch("https://api.github.com/user", {
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/vnd.github+json",
          "user-agent": "saddam-app",
        },
        cache: "no-store",
      });
      if (!res.ok) return NextResponse.json({ error: "bad_token", status: res.status }, { status: 401 });
      const me = (await res.json()) as { login: string; html_url: string };
      return NextResponse.json({ ok: true, login: me.login, htmlUrl: me.html_url });
    }

    if (body.action === "createRepo") {
      const name = (body.name ?? "saddam-tv").replace(/[^a-zA-Z0-9._-]/g, "-");
      const res = await fetch("https://api.github.com/user/repos", {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/vnd.github+json",
          "content-type": "application/json",
          "user-agent": "saddam-app",
        },
        body: JSON.stringify({
          name,
          private: body.isPrivate ?? false,
          description: "SADDAM TV — IPTV web app (Next.js + PostgreSQL)",
          auto_init: true,
        }),
        cache: "no-store",
      });
      if (!res.ok) {
        const detail = await res.text();
        return NextResponse.json({ error: "repo_failed", status: res.status, detail }, { status: 502 });
      }
      const repo = (await res.json()) as { html_url: string; clone_url: string; full_name: string };
      return NextResponse.json({ ok: true, repo });
    }

    return NextResponse.json({ error: "bad_action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: "server", detail: String(e) }, { status: 500 });
  }
}
