import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ConfigError, sessionSecret } from "./db";

export const MEMBER_COOKIE = "pgoat_m";
export const ADMIN_COOKIE = "pgoat_a";
const MEMBER_DAYS = 60;
const ADMIN_HOURS = 24 * 30;

function secret(): string {
  const s = sessionSecret();
  if (!s || s.length < 16) throw new ConfigError("session key is not ready (set SESSION_SECRET of 16+ characters, or check Firestore access)");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeToken(kind: "m" | "a", subject: string, ttlMs: number): string {
  const body = Buffer.from(JSON.stringify({ k: kind, s: subject, e: Date.now() + ttlMs })).toString("base64url");
  return body + "." + sign(body);
}

export function readToken(token: string | undefined, kind: "m" | "a"): string | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    if (p.k !== kind || typeof p.s !== "string" || p.e < Date.now()) return null;
    return p.s;
  } catch {
    return null;
  }
}

const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

export function setMemberCookie(res: NextResponse, memberId: string) {
  res.cookies.set(MEMBER_COOKIE, makeToken("m", memberId, MEMBER_DAYS * 864e5), { ...cookieBase, maxAge: MEMBER_DAYS * 86400 });
}
export function setAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, makeToken("a", "admin", ADMIN_HOURS * 36e5), { ...cookieBase, maxAge: ADMIN_HOURS * 3600 });
}

export async function memberId(): Promise<string | null> {
  return readToken((await cookies()).get(MEMBER_COOKIE)?.value, "m");
}
export async function isAdmin(): Promise<boolean> {
  return readToken((await cookies()).get(ADMIN_COOKIE)?.value, "a") === "admin";
}

export function passwordMatches(input: string): boolean {
  const want = process.env.ADMIN_PASSWORD;
  if (!want) return false; // password login is optional; the secret admin link is the default
  const a = createHmac("sha256", "cmp").update(input).digest();
  const b = createHmac("sha256", "cmp").update(want).digest();
  return timingSafeEqual(a, b);
}

export function keyMatches(input: string, want: string | undefined): boolean {
  if (!want || !input) return false;
  const a = createHmac("sha256", "cmp").update(input).digest();
  const b = createHmac("sha256", "cmp").update(want).digest();
  return timingSafeEqual(a, b);
}
