import { NextResponse } from "next/server";
import { ConfigError } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

// Wrap a route handler: known errors become Thai messages the UI can show as-is.
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof ConfigError) return json({ error: "ระบบยังตั้งค่าไม่ครบ: " + e.message }, 503);
      const fe = e as { code?: number | string };
      // Firestore: 6 ALREADY_EXISTS (a unique doc was created twice), 10 ABORTED (transaction contention)
      if (fe.code === 6 || fe.code === "already-exists") return json({ error: "ข้อมูลซ้ำกับที่มีอยู่แล้ว" }, 409);
      if (fe.code === 10 || fe.code === "aborted") return json({ error: "มีคนทำรายการพร้อมกัน ลองใหม่อีกครั้ง" }, 409);
      console.error(e);
      return json({ error: "ระบบขัดข้อง ลองใหม่อีกครั้ง" }, 500);
    }
  };
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "ข้อมูลที่ส่งมาไม่ถูกต้อง");
  }
}

export function str(v: unknown, max = 200): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
}

// Only allow image urls the app serves itself.
export function imageUrl(v: unknown): string | null {
  if (v === null || v === "") return null;
  if (typeof v !== "string") throw new HttpError(400, "ที่อยู่ภาพไม่ถูกต้อง");
  if (/^\/art\/[a-z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(v) || /^\/api\/assets\/[0-9a-f-]{36}$/.test(v)) return v;
  throw new HttpError(400, "ที่อยู่ภาพไม่ถูกต้อง");
}
