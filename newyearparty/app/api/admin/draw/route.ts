import { allPairs, audit, db, getDrawState, listMembers, now, type Phase } from "@/lib/db";
import { checkMatching, derange } from "@/lib/derange";
import { body, HttpError, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

// Draw lifecycle: open (sign-ups) → closed → matched (Generate) → revealing (members draw) → ended.
// Every change runs in one Firestore transaction that reads meta/draw first, so two organizers
// pressing buttons at once can't both win.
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
  const fs = await db();
  const drawRef = fs.doc("meta/draw");

  const result = await fs.runTransaction(async tx => {
    // reads first (Firestore rule), writes after
    const st = await getDrawState(fs, tx);
    const pairs = await allPairs(fs, tx);

    if (action in MOVES) {
      const mv = MOVES[action];
      if (!mv.from.includes(st.phase)) throw new HttpError(409, `ทำไม่ได้ตอนสถานะ "${LABEL[st.phase]}"`);
      if (action === "open" && pairs.length) throw new HttpError(409, "มี Matching อยู่แล้ว ต้อง Reset ก่อนเปิดรับสมัครใหม่");
      tx.update(drawRef, { phase: mv.to, updated_at: now() });
      await audit(fs, "admin", "draw_" + action, { from: st.phase, to: mv.to }, tx);
      return { phase: mv.to };
    }

    if (action === "generate") {
      if (st.phase !== "closed") throw new HttpError(409, "ต้องปิดรับสมัครก่อน แล้วจึงสร้าง Matching");
      if (pairs.length) throw new HttpError(409, "มี Matching อยู่แล้ว");
      const ids = (await listMembers(fs, tx)).filter(m => m.draw_opt === "in").map(m => m.id);
      if (ids.length < 2) throw new HttpError(409, "ต้องมีผู้ประสงค์จับฉลากอย่างน้อย 2 คน");
      const made = derange(ids);
      const check = checkMatching(ids, made);
      if (!check.ok) throw new HttpError(500, "ตรวจ Matching ไม่ผ่าน ลองใหม่อีกครั้ง");
      for (const p of made) {
        // create() fails if the doc exists: one match per giver, and one giver per receiver.
        tx.create(fs.doc("matches/" + p.giver), { receiver_id: p.receiver, created_at: now() });
        tx.create(fs.doc("receivers/" + p.receiver), { giver_id: p.giver, created_at: now() });
      }
      tx.update(drawRef, { phase: "matched", participants: ids, generated_at: now(), updated_at: now() });
      await audit(fs, "admin", "draw_generate", { participants: ids.length }, tx);
      return { phase: "matched" as Phase, check };
    }

    if (action === "reset") {
      if (str(b.confirm, 20) !== "RESET") throw new HttpError(400, "พิมพ์คำว่า RESET เพื่อยืนยัน");
      const reason = str(b.reason, 300);
      if (!reason) throw new HttpError(400, "ใส่เหตุผลการ Reset ก่อน (บันทึกลง Audit Log)");
      const viewed = (await listMembers(fs, tx)).filter(m => m.result_viewed_at);
      const receivers = await tx.get(fs.collection("receivers"));
      for (const p of pairs) tx.delete(fs.doc("matches/" + p.giver));
      for (const r of receivers.docs) tx.delete(r.ref);
      for (const m of viewed) tx.update(fs.doc("members/" + m.id), { result_viewed_at: null });
      tx.update(drawRef, { phase: "closed", participants: [], generated_at: null, updated_at: now() });
      await audit(fs, "admin", "draw_reset", { from: st.phase, removedPairs: pairs.length, reason }, tx);
      return { phase: "closed" as Phase };
    }

    throw new HttpError(400, "ไม่รู้จักคำสั่งนี้");
  });
  return json({ ok: true, ...result });
});
