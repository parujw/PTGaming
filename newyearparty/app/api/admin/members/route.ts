import { audit, db, listMembers, now, randomPin, randomToken } from "@/lib/db";
import { body, HttpError, imageUrl, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const b = await body(req);
  const nickname = str(b.nickname, 40);
  if (!nickname) throw new HttpError(400, "ใส่ชื่อเล่นก่อน");
  const character = str(b.character, 60) || "พ." + nickname;
  const fs = await db();
  const id = await fs.runTransaction(async tx => {
    const all = await listMembers(fs, tx);
    if (all.some(m => m.nickname === nickname)) throw new HttpError(409, "มีชื่อเล่นนี้อยู่แล้ว");
    const next = Math.max(0, ...all.map(m => (/^m\d+$/.test(m.id) ? Number(m.id.slice(1)) : 0))) + 1;
    const id = "m" + String(next).padStart(2, "0");
    tx.create(fs.doc("members/" + id), {
      nickname, character_name: character, costume: str(b.costume, 80),
      photo_url: imageUrl(b.photo ?? null), character_url: imageUrl(b.art ?? null),
      pin: randomPin(), token: randomToken(), sort: Math.max(0, ...all.map(m => m.sort)) + 1,
      pin_fails: 0, pin_locked_until: null, invite_opened_at: null, rsvp: null, rsvp_at: null,
      draw_opt: null, draw_opt_at: null, result_viewed_at: null, created_at: now(),
    });
    await audit(fs, "admin", "member_add", { id, nickname }, tx);
    return id;
  });
  return json({ ok: true, id });
});
