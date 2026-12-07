import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const ADMIN_COOKIE = "saddam_admin";
export const DEFAULT_ADMIN_PASSWORD = "SADDAM-ADMIN";

export function sha256(input: string) {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export async function ensureSeed() {
  const existing = await db.select().from(settings).where(eq(settings.key, "admin_pass_hash")).limit(1);
  if (existing.length === 0) {
    await db.insert(settings).values({ key: "admin_pass_hash", value: sha256(DEFAULT_ADMIN_PASSWORD) });
  }
}

export async function getAdminHash() {
  await ensureSeed();
  const row = await db.select().from(settings).where(eq(settings.key, "admin_pass_hash")).limit(1);
  return row[0]?.value ?? sha256(DEFAULT_ADMIN_PASSWORD);
}

export function makeToken(hash: string) {
  const expiry = Date.now() + 12 * 3600 * 1000;
  const payload = expiry.toString(36);
  const sig = createHmac("sha256", hash).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string | undefined, hash: string) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expiry = parseInt(payload, 36);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;
  const expected = createHmac("sha256", hash).update(payload).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export async function requireAdmin(): Promise<boolean> {
  const hash = await getAdminHash();
  const store = await cookies();
  const fromCookie = store.get(ADMIN_COOKIE)?.value;
  if (verifyToken(fromCookie, hash)) return true;
  const header = store.get("x-saddam-admin")?.value;
  return verifyToken(header, hash);
}

export function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = (n: number) =>
    Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `SDD-${block(4)}-${block(4)}`;
}
