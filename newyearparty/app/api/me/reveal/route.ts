import { audit, db, getDrawState, getMember, listMembers, now, publicMember, receiverOf } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { memberId } from "@/lib/auth";

// Returns ONLY the signed-in member's own receiver. The receiver was fixed when the organizer
// generated the matching; the animation on the client is just a show.
export const POST = route(async () => {
  const fs = await db();
  const id = await memberId();
  if (!id) throw new HttpError(401, "กรุณาเลือกชื่อและใส่ PIN ก่อน");
  const res = await fs.runTransaction(async tx => {
    const m = await getMember(fs, id, tx);
    if (!m) throw new HttpError(401, "ไม่พบชื่อนี้ในรายชื่อแล้ว เลือกชื่อใหม่อีกครั้ง");
    const st = await getDrawState(fs, tx);
    if (st.phase !== "revealing" && st.phase !== "ended") throw new HttpError(409, "ยังไม่เปิดให้จับฉลาก รอทีมจัดงานส่งสัญญาณก่อนนะ");
    if (!st.participants.includes(m.id)) throw new HttpError(403, "คุณไม่ได้อยู่ในรายชื่อผู้ร่วมจับฉลากรอบนี้");
    if (st.phase === "ended" && !m.result_viewed_at) throw new HttpError(409, "ปิดระบบจับฉลากแล้ว ติดต่อทีมจัดงาน");
    const receiverId = await receiverOf(fs, m.id, tx);
    if (!receiverId) throw new HttpError(404, "ไม่พบผลจับฉลากของคุณ ติดต่อทีมจัดงาน");
    const first = !m.result_viewed_at;
    if (first) {
      tx.update(fs.doc("members/" + m.id), { result_viewed_at: now() });
      await audit(fs, "member:" + m.id, "result_viewed", {}, tx);
    }
    return { first, receiverId, participants: st.participants };
  });
  const roster = (await listMembers(fs)).filter(r => res.participants.includes(r.id));
  const receiver = roster.find(r => r.id === res.receiverId);
  if (!receiver) throw new HttpError(500, "ข้อมูลผู้รับไม่ครบ ติดต่อทีมจัดงาน");
  return json({ first: res.first, receiver: publicMember(receiver), roster: roster.map(publicMember) });
});
