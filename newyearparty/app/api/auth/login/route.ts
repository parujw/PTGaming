import { NextResponse } from "next/server";
import { audit, db, getMember } from "@/lib/db";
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
  const fs = await db();
  const ref = fs.doc("members/" + id);
  // Check and count failures inside a transaction so parallel guesses can't skip the lock.
  const outcome = await fs.runTransaction(async tx => {
    const m = await getMember(fs, id, tx);
    if (!m) return { err: new HttpError(404, "ไม่พบชื่อนี้ในรายชื่อ") };
    if (m.pin_locked_until && m.pin_locked_until > new Date()) {
      const mins = Math.ceil((m.pin_locked_until.getTime() - Date.now()) / 60000);
      return { err: new HttpError(429, `ใส่ PIN ผิดหลายครั้ง รออีก ${mins} นาทีแล้วลองใหม่`) };
    }
    if (pin !== m.pin) {
      const fails = (m.pin_fails ?? 0) + 1;
      if (fails >= MAX_FAILS) {
        tx.update(ref, { pin_fails: 0, pin_locked_until: new Date(Date.now() + LOCK_MINUTES * 60000) });
        await audit(fs, "system", "pin_locked", { member: id }, tx);
        return { err: new HttpError(429, `ใส่ PIN ผิด ${MAX_FAILS} ครั้ง ล็อกไว้ ${LOCK_MINUTES} นาที`) };
      }
      tx.update(ref, { pin_fails: fails });
      return { err: new HttpError(401, `PIN ไม่ถูกต้อง (เหลืออีก ${MAX_FAILS - fails} ครั้ง)`) };
    }
    tx.update(ref, { pin_fails: 0, pin_locked_until: null });
    return { member: { ...m, pin_fails: 0, pin_locked_until: null } };
  });
  if (outcome.err) throw outcome.err;
  const res = NextResponse.json(await mePayload(fs, outcome.member!), { headers: { "Cache-Control": "no-store" } });
  setMemberCookie(res, id);
  return res;
});
