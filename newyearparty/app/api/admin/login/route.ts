import { NextResponse } from "next/server";
import { passwordMatches, setAdminCookie } from "@/lib/auth";
import { audit, db } from "@/lib/db";
import { body, HttpError, route, str } from "@/lib/http";

// Simple in-memory slow-down per server instance against password guessing.
const fails = new Map<string, { n: number; until: number }>();

export const POST = route(async (req: Request) => {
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
  const sql = await db();
  await audit(sql, "admin", "login", {});
  const res = NextResponse.json({ ok: true });
  setAdminCookie(res);
  return res;
});
