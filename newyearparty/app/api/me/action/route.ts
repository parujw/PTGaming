import { audit, db, getDrawState, type MemberRow } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { mePayload, requireMember } from "@/lib/me";

// One endpoint for the member's own answers: open the invitation, RSVP, join the draw or not.
export const POST = route(async (req: Request) => {
  const sql = await db();
  const m = await requireMember(sql);
  const b = await body<{ type?: string; value?: string }>(req);
  let row: MemberRow | undefined;

  if (b.type === "open") {
    [row] = await sql<MemberRow[]>`update members set invite_opened_at = coalesce(invite_opened_at, now()) where id = ${m.id} returning *`;
  } else if (b.type === "rsvp") {
    if (b.value !== "yes" && b.value !== "no") throw new HttpError(400, "เลือกเข้าร่วมหรือไม่เข้าร่วม");
    [row] = await sql<MemberRow[]>`update members set rsvp = ${b.value}, rsvp_at = now() where id = ${m.id} returning *`;
    await audit(sql, "member:" + m.id, "rsvp", { value: b.value });
  } else if (b.type === "draw") {
    if (b.value !== "in" && b.value !== "out") throw new HttpError(400, "เลือกร่วมจับฉลากหรือขอผ่าน");
    row = await sql.begin(async tx => {
      await tx`select 1 from draw_state where id = 1 for update`;
      const st = await getDrawState(tx);
      if (st.phase !== "open") throw new HttpError(409, "ปิดรับสมัครจับฉลากแล้ว ติดต่อทีมจัดงานถ้าต้องการเปลี่ยน");
      const [r] = await tx<MemberRow[]>`update members set draw_opt = ${b.value!}, draw_opt_at = now() where id = ${m.id} returning *`;
      await audit(tx, "member:" + m.id, "draw_opt", { value: b.value });
      return r;
    });
  } else {
    throw new HttpError(400, "ไม่รู้จักคำสั่งนี้");
  }
  return json(await mePayload(sql, row!));
});
