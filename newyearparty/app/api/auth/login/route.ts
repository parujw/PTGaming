import { NextResponse } from "next/server";
import { audit, db, type MemberRow } from "@/lib/db";
import { setMemberCookie } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { mePayload } from "@/lib/me";

const MAX_FAILS = 5;
const LOCK_MINUTES = 10;

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const id = str(b.memberId, 20);
  const pin = str(b.pin, 10);
  if (!id) throw new HttpError(400, "เลือกชื่อของคุณก่อน");
  if (!/^\d{4}$/.test(pin)) throw new HttpError(400, "PIN เป็นตัวเลข 4 หลัก");
  const sql = await db();
  const [m] = await sql<MemberRow[]>`select * from members where id = ${id}`;
  if (!m) throw new HttpError(404, "ไม่พบชื่อนี้ในรายชื่อ");
  if (m.pin_locked_until && m.pin_locked_until > new Date()) {
    const mins = Math.ceil((m.pin_locked_until.getTime() - Date.now()) / 60000);
    throw new HttpError(429, `ใส่ PIN ผิดหลายครั้ง รออีก ${mins} นาทีแล้วลองใหม่`);
  }
  if (pin !== m.pin) {
    const fails = m.pin_fails + 1;
    if (fails >= MAX_FAILS) {
      await sql`update members set pin_fails = 0, pin_locked_until = now() + ${LOCK_MINUTES + " minutes"}::interval where id = ${id}`;
      await audit(sql, "system", "pin_locked", { member: id });
      throw new HttpError(429, `ใส่ PIN ผิด ${MAX_FAILS} ครั้ง ล็อกไว้ ${LOCK_MINUTES} นาที`);
    }
    await sql`update members set pin_fails = ${fails} where id = ${id}`;
    throw new HttpError(401, `PIN ไม่ถูกต้อง (เหลืออีก ${MAX_FAILS - fails} ครั้ง)`);
  }
  const [fresh] = await sql<MemberRow[]>`update members set pin_fails = 0, pin_locked_until = null where id = ${id} returning *`;
  const res = NextResponse.json(await mePayload(sql, fresh), { headers: { "Cache-Control": "no-store" } });
  setMemberCookie(res, id);
  return res;
});
