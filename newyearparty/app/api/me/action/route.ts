import { audit, db, getDrawState, getMember, now } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { mePayload, requireMember } from "@/lib/me";

// One endpoint for the member's own answers: open the invitation, RSVP, join the draw or not.
export const POST = route(async (req: Request) => {
  const fs = await db();
  const m = await requireMember(fs);
  const b = await body<{ type?: string; value?: string }>(req);
  const ref = fs.doc("members/" + m.id);

  if (b.type === "open") {
    if (!m.invite_opened_at) await ref.update({ invite_opened_at: now() });
  } else if (b.type === "rsvp") {
    if (b.value !== "yes" && b.value !== "no") throw new HttpError(400, "เลือกเข้าร่วมหรือไม่เข้าร่วม");
    await ref.update({ rsvp: b.value, rsvp_at: now() });
    await audit(fs, "member:" + m.id, "rsvp", { value: b.value });
  } else if (b.type === "draw") {
    if (b.value !== "in" && b.value !== "out") throw new HttpError(400, "เลือกร่วมจับฉลากหรือขอผ่าน");
    // Reads the draw phase in the same transaction, so a change can't slip in after sign-ups close.
    await fs.runTransaction(async tx => {
      const st = await getDrawState(fs, tx);
      if (st.phase !== "open") throw new HttpError(409, "ปิดรับสมัครจับฉลากแล้ว ติดต่อทีมจัดงานถ้าต้องการเปลี่ยน");
      tx.update(ref, { draw_opt: b.value, draw_opt_at: now() });
      await audit(fs, "member:" + m.id, "draw_opt", { value: b.value }, tx);
    });
  } else {
    throw new HttpError(400, "ไม่รู้จักคำสั่งนี้");
  }
  return json(await mePayload(fs, (await getMember(fs, m.id))!));
});
