"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { GiftBox } from "../Art";
import type { Ctx } from "../Journey";
import { sfx } from "../sound";
import { BigButton, LiveGoat, StepHeader } from "../ui";

// STEP 05 — gift exchange rules, then opt in or out of the draw (separate from the RSVP).
export function StepRules({ c }: { c: Ctx }) {
  const { event, member, phase, inDraw } = c.me;
  const [busy, setBusy] = useState<"in" | "out" | null>(null);
  const open = phase === "open";
  const money = event.minGift.toLocaleString("th-TH");

  async function choose(v: "in" | "out") {
    setBusy(v);
    const ok = await c.act("draw", v);
    setBusy(null);
    if (!ok) return;
    if (v === "in") { sfx.bleat(1.1); sfx.fanfare(); c.celebrate({ ms: 1500 }); c.toast("ลงชื่อร่วมแลกของขวัญแล้ว!"); c.go(6); }
    else c.toast("บันทึกแล้ว ไม่ร่วมแลกของขวัญรอบนี้");
  }

  return (
    <section className="rules">
      <StepHeader n={5} kicker={"ขั้นต่ำ " + money + " บาท"} title="กติกาแลกของขวัญ พ." />
      <div className="rules__hero">
        <LiveGoat size={110} outfit="tux" prop="gift" glasses="round" moveKind="hop" />
        <motion.div animate={{ rotate: [-3, 3, -3], y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><GiftBox size={120} /></motion.div>
        <LiveGoat size={110} hat="party" prop="sign" mood="wink" moveKind="sway" flip />
      </div>
      <ol className="rules__list card">
        {event.rules.map((r, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
            <span className="rules__n">{i + 1}</span>
            <span>{r.replaceAll("{min}", money)}</span>
          </motion.li>
        ))}
      </ol>
      <div className="card ideas">
        <h3>ไอเดียของขวัญ พ.</h3>
        <ul className="ideas__chips">{event.giftExamples.map(g => <li key={g}>{g}</li>)}</ul>
      </div>

      <div className="card optin">
        <h3>จะร่วมแลกของขวัญไหม?</h3>
        {open ? (
          <>
            <p className="note">{event.closeAtText} · เปลี่ยนใจได้จนกว่าจะปิดรับ</p>
            <div className="choice">
              <button type="button" className={"choice__btn" + (member.drawOpt === "in" ? " is-on" : "")} disabled={!!busy} onClick={() => choose("in")}>
                <b>พ.พร้อม!</b><span>ร่วมจับฉลากแลกของขวัญ</span>
              </button>
              <button type="button" className={"choice__btn choice__btn--no" + (member.drawOpt === "out" ? " is-on" : "")} disabled={!!busy} onClick={() => choose("out")}>
                <b>ขอผ่าน</b><span>ไม่ร่วมแลกของขวัญรอบนี้</span>
              </button>
            </div>
          </>
        ) : (
          <p className="optin__closed">
            ปิดรับสมัครแล้ว · {inDraw ? "คุณอยู่ในรายชื่อผู้ร่วมแลกของขวัญ" : "คุณไม่ได้อยู่ในรายชื่อแลกของขวัญรอบนี้"}
          </p>
        )}
      </div>
      <BigButton onClick={() => c.go(member.drawOpt === "in" || inDraw ? 6 : 8)} variant={member.drawOpt ? "gold" : "ghost"}>
        {member.drawOpt === "in" || inDraw ? "เข้าห้องรอลุ้น" : "ข้ามไปหน้าสรุป"}
      </BigButton>
    </section>
  );
}
