"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Logo, Portrait, Sparkle } from "../Art";
import { fullName } from "../api";
import type { Ctx } from "../Journey";
import { sfx } from "../sound";
import { BigButton, LiveGoat, Marquee } from "../ui";

// STEP 02 — the personal invitation, with the member's own character in the spotlight.
export function StepInvite({ c }: { c: Ctx }) {
  const { member, event } = c.me;
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);

  const { celebrate } = c;
  useEffect(() => {
    sfx.chime();
    const t = setTimeout(() => celebrate({ fireworks: false, ms: 1800 }), 300);
    return () => clearTimeout(t);
  }, [celebrate]);

  async function answer(v: "yes" | "no") {
    setBusy(v);
    const ok = await c.act("rsvp", v);
    setBusy(null);
    if (ok) {
      if (v === "yes") { sfx.fanfare(); c.celebrate({ fireworks: true, ms: 1800 }); c.toast("บันทึกแล้ว เจอกันในงาน!"); }
      else c.toast("บันทึกแล้ว เสียดายจัง แต่ยังร่วมจับฉลากได้นะ");
    }
  }

  return (
    <section className="invite">
      <div className="invite__stage">
        <div className="spot" aria-hidden />
        <motion.div className="invite__frame" initial={{ scale: 0.7, rotate: -4, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 110, damping: 12 }}>
          <Marquee />
          <Portrait art={member.art} photo={member.photo} alt={"ภาพตัวละคร " + fullName(member)} className="portrait--xl" />
        </motion.div>
        <div className="invite__goats invite__goats--l"><LiveGoat size={110} outfit="tux" prop="gift" glasses="round" moveKind="hop" /></div>
        <div className="invite__goats invite__goats--r"><LiveGoat size={110} hat="party" prop="flag" mood="laugh" moveKind="dance" flip delay={0.3} /></div>
      </div>

      <div className="invite__card card card--letter">
        <motion.h1 className="invite__name" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
          {fullName(member)}
        </motion.h1>
        <p className="invite__congrats"><Sparkle size={18} /> ขอแสดงความยินดี! <Sparkle size={18} color="#ff5fa8" /></p>
        <p className="invite__body">ท่านได้รับบัตรเชิญเข้าร่วมงานปีใหม่ บขย.</p>
        <Logo compact />
        <p className="invite__tag">พี่ให้ พี่ลุ้น พี่รวย!</p>
        <dl className="invite__facts">
          <div><dt>วันที่</dt><dd>{event.dateText}</dd></div>
          <div><dt>สถานที่</dt><dd>{event.venue}</dd></div>
        </dl>
        {event.announcement ? <p className="note">{event.announcement}</p> : null}

        <div className="choice" role="group" aria-label="ตอบรับเข้าร่วมงาน">
          <button type="button" className={"choice__btn" + (member.rsvp === "yes" ? " is-on" : "")} disabled={!!busy} onClick={() => answer("yes")}>
            <b>ประสงค์เข้าร่วมงาน</b><span>ไปแน่นอน แพะไม่พลาด</span>
          </button>
          <button type="button" className={"choice__btn choice__btn--no" + (member.rsvp === "no" ? " is-on" : "")} disabled={!!busy} onClick={() => answer("no")}>
            <b>ไม่สามารถเข้าร่วมงานได้</b><span>ฝากความฮาไว้ก่อน</span>
          </button>
        </div>
        {member.rsvp ? (
          <p className="note">คำตอบของคุณ: <b>{member.rsvp === "yes" ? "เข้าร่วมงาน" : "ไม่เข้าร่วมงาน"}</b> · เปลี่ยนได้จนถึงวันงาน</p>
        ) : null}
        <BigButton onClick={() => c.go(3)} disabled={!member.rsvp}>ไปดูกันว่ามีอะไรบ้าง</BigButton>
        <button type="button" className="linkbtn" onClick={() => void c.logout()}>ไม่ใช่ฉัน? เปลี่ยนชื่อ</button>
      </div>
    </section>
  );
}
