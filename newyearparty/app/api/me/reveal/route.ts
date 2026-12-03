import { audit, db, getDrawState, publicMember, type MemberRow } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { requireMember } from "@/lib/me";

// Returns ONLY the signed-in member's own receiver. The receiver was fixed when the organizer
// generated the matching; the animation on the client is just a show.
export const POST = route(async () => {
  const sql = await db();
  const m = await requireMember(sql);
  const st = await getDrawState(sql);
  if (st.phase !== "revealing" && st.phase !== "ended") throw new HttpError(409, "ยังไม่เปิดให้จับฉลาก รอทีมจัดงานส่งสัญญาณก่อนนะ");
  if (!st.participants.includes(m.id)) throw new HttpError(403, "คุณไม่ได้อยู่ในรายชื่อผู้ร่วมจับฉลากรอบนี้");
  if (st.phase === "ended" && !m.result_viewed_at) throw new HttpError(409, "ปิดระบบจับฉลากแล้ว ติดต่อทีมจัดงาน");
  const [match] = await sql<{ receiver_id: string }[]>`select receiver_id from matches where giver_id = ${m.id}`;
  if (!match) throw new HttpError(404, "ไม่พบผลจับฉลากของคุณ ติดต่อทีมจัดงาน");
  const roster = await sql<MemberRow[]>`
    select id, nickname, character_name, costume, photo_url, character_url from members
    where id = any(${st.participants}) order by sort, nickname`;
  const receiver = roster.find(r => r.id === match.receiver_id);
  if (!receiver) throw new HttpError(500, "ข้อมูลผู้รับไม่ครบ ติดต่อทีมจัดงาน");
  const first = !m.result_viewed_at;
  if (first) {
    await sql`update members set result_viewed_at = now() where id = ${m.id} and result_viewed_at is null`;
    await audit(sql, "member:" + m.id, "result_viewed");
  }
  return json({ first, receiver: publicMember(receiver), roster: roster.map(publicMember) });
});
