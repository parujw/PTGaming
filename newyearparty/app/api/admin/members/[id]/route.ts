import { audit, db, getDrawState } from "@/lib/db";
import { body, HttpError, imageUrl, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const b = await body(req);
  const sql = await db();
  const [cur] = await sql`select id from members where id = ${id}`;
  if (!cur) throw new HttpError(404, "ไม่พบสมาชิก");
  const set: Record<string, unknown> = {};
  if ("nickname" in b) { const v = str(b.nickname, 40); if (!v) throw new HttpError(400, "ชื่อเล่นว่างไม่ได้"); set.nickname = v; }
  if ("character" in b) { const v = str(b.character, 60); if (!v) throw new HttpError(400, "ชื่อตัวละครว่างไม่ได้"); set.character_name = v; }
  if ("costume" in b) set.costume = str(b.costume, 80);
  if ("photo" in b) set.photo_url = imageUrl(b.photo);
  if ("art" in b) set.character_url = imageUrl(b.art);
  if ("sort" in b && Number.isInteger(b.sort)) set.sort = b.sort;
  if ("pin" in b) { const p = str(b.pin, 4); if (!/^\d{4}$/.test(p)) throw new HttpError(400, "PIN ต้องเป็นตัวเลข 4 หลัก"); set.pin = p; set.pin_fails = 0; set.pin_locked_until = null; }
  if ("unlock" in b) { set.pin_fails = 0; set.pin_locked_until = null; }
  if ("rsvp" in b) { if (![null, "yes", "no"].includes(b.rsvp as never)) throw new HttpError(400, "สถานะไม่ถูกต้อง"); set.rsvp = b.rsvp; set.rsvp_at = b.rsvp ? new Date() : null; }
  if ("drawOpt" in b) {
    if (![null, "in", "out"].includes(b.drawOpt as never)) throw new HttpError(400, "สถานะไม่ถูกต้อง");
    const st = await getDrawState(sql);
    if (st.phase !== "open" && st.phase !== "closed") throw new HttpError(409, "สร้าง Matching แล้ว เปลี่ยนรายชื่อผู้ร่วมจับฉลากไม่ได้ ต้อง Reset ก่อน");
    set.draw_opt = b.drawOpt; set.draw_opt_at = b.drawOpt ? new Date() : null;
  }
  if (!Object.keys(set).length) throw new HttpError(400, "ไม่มีอะไรให้บันทึก");
  await sql`update members set ${sql(set)} where id = ${id}`;
  const logged = { ...set };
  if ("pin" in logged) logged.pin = "****";
  await audit(sql, "admin", "member_edit", { id, fields: Object.keys(set), ...("drawOpt" in b || "rsvp" in b ? logged : {}) });
  return json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const sql = await db();
  const st = await getDrawState(sql);
  if (st.participants.includes(id)) throw new HttpError(409, "สมาชิกคนนี้อยู่ในผลจับฉลากรอบนี้ ต้อง Reset Matching ก่อนลบ");
  const [m] = await sql<{ nickname: string }[]>`delete from members where id = ${id} returning nickname`;
  if (!m) throw new HttpError(404, "ไม่พบสมาชิก");
  await audit(sql, "admin", "member_delete", { id, nickname: m.nickname });
  return json({ ok: true });
});
