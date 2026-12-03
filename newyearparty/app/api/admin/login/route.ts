import { NextResponse } from "next/server";
import { passwordMatches, setAdminCookie } from "@/lib/auth";
import { audit, db } from "@/lib/db";
import { body, HttpError, json, route, str } from "@/lib/http";

// Simple in-memory slow-down per server instance against password guessing.
const fails = new Map<string, { n: number; until: number }>();

// Tells the login screen whether password login exists (otherwise only the secret link works).
export const GET = route(async () => json({ password: !!process.env.ADMIN_PASSWORD }));

export const POST = route(async (req: Request) => {
  if (!process.env.ADMIN_PASSWORD) throw new HttpError(403, "เข้าหน้านี้ด้วยลิงก์ผู้ดูแล (/a/...) แทนรหัสผ่าน");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const f = fails.get(ip);
  if (f && f.until > Date.now()) throw new HttpError(429, "ลองผิดหลายครั้ง รอสักครู่แล้วลองใหม่");
  const b = await body(req);
  if (!passwordMatches(str(b.password, 200))) {
    const n = (f?.n ?? 0) + 1;
    fails.set(ip, { n, until: n >= 5 ? Date.now() + 5 * 60000 : 0 });
    throw new HttpError(401, "รหัสผ่านไม่ถูกต้อง");
  }
  fails.delete(ip);
  await audit(await db(), "admin", "login", {});
  const res = NextResponse.json({ ok: true });
  setAdminCookie(res);
  return res;
});
