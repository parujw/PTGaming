import { audit, db, getDrawState, type Phase } from "@/lib/db";
import { checkMatching, derange } from "@/lib/derange";
import { body, HttpError, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

// Draw lifecycle: open (sign-ups) → closed → matched (Generate) → revealing (members draw) → ended.
// Every change runs in one transaction with the draw_state row locked.
const MOVES: Record<string, { from: Phase[]; to: Phase }> = {
  open: { from: ["closed"], to: "open" },
  close: { from: ["open"], to: "closed" },
  reveal: { from: ["matched", "ended"], to: "revealing" },
  end: { from: ["revealing"], to: "ended" },
};

const LABEL: Record<Phase, string> = {
  open: "เปิดรับสมัคร", closed: "ปิดรับสมัคร", matched: "สร้าง Matching แล้ว", revealing: "เปิดให้จับฉลาก", ended: "ปิดระบบจับฉลาก",
};

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const b = await body(req);
  const action = str(b.action, 20);
  const sql = await db();

  const result = await sql.begin(async tx => {
    await tx`select 1 from draw_state where id = 1 for update`;
    const st = await getDrawState(tx);

    if (action in MOVES) {
      const mv = MOVES[action];
      if (!mv.from.includes(st.phase)) throw new HttpError(409, `ทำไม่ได้ตอนสถานะ "${LABEL[st.phase]}"`);
      if (action === "open") {
        const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from matches`;
        if (n) throw new HttpError(409, "มี Matching อยู่แล้ว ต้อง Reset ก่อนเปิดรับสมัครใหม่");
      }
      await tx`update draw_state set phase = ${mv.to}, updated_at = now() where id = 1`;
      await audit(tx, "admin", "draw_" + action, { from: st.phase, to: mv.to });
      return { phase: mv.to };
    }

    if (action === "generate") {
      if (st.phase !== "closed") throw new HttpError(409, "ต้องปิดรับสมัครก่อน แล้วจึงสร้าง Matching");
      const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from matches`;
      if (n) throw new HttpError(409, "มี Matching อยู่แล้ว");
      const people = await tx<{ id: string }[]>`select id from members where draw_opt = 'in' order by sort, id`;
      const ids = people.map(p => p.id);
      if (ids.length < 2) throw new HttpError(409, "ต้องมีผู้ประสงค์จับฉลากอย่างน้อย 2 คน");
      const pairs = derange(ids);
      const check = checkMatching(ids, pairs);
      if (!check.ok) throw new HttpError(500, "ตรวจ Matching ไม่ผ่าน ลองใหม่อีกครั้ง");
      for (const p of pairs) await tx`insert into matches (giver_id, receiver_id) values (${p.giver}, ${p.receiver})`;
      await tx`update draw_state set phase = 'matched', participants = ${ids}, generated_at = now(), updated_at = now() where id = 1`;
      await audit(tx, "admin", "draw_generate", { participants: ids.length });
      return { phase: "matched" as Phase, check };
    }

    if (action === "reset") {
      if (str(b.confirm, 20) !== "RESET") throw new HttpError(400, 'พิมพ์คำว่า RESET เพื่อยืนยัน');
      const reason = str(b.reason, 300);
      if (!reason) throw new HttpError(400, "ใส่เหตุผลการ Reset ก่อน (บันทึกลง Audit Log)");
      const del = await tx`delete from matches returning giver_id`;
      await tx`update members set result_viewed_at = null`;
      await tx`update draw_state set phase = 'closed', participants = '{}', generated_at = null, updated_at = now() where id = 1`;
      await audit(tx, "admin", "draw_reset", { from: st.phase, removedPairs: del.length, reason });
      return { phase: "closed" as Phase };
    }

    throw new HttpError(400, "ไม่รู้จักคำสั่งนี้");
  });
  return json({ ok: true, ...result });
});
