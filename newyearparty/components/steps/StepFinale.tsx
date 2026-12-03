"use client";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { Logo, Portrait, Sparkle } from "../Art";
import type { Ctx } from "../Journey";
import { sfx } from "../sound";
import { BigButton, GoatParade, LiveGoat } from "../ui";

// STEP 08 — "แล้วมาเจอกัน!" the whole team on one poster.
export function StepFinale({ c }: { c: Ctx }) {
  const { event, inDraw, canReveal } = c.me;
  const { celebrate } = c;
  useEffect(() => { sfx.fanfare(); celebrate({ fireworks: true, ms: 2500 }); }, [celebrate]);
  const team = c.members;
  const custom = event.images?.finale;

  return (
    <section className="finale">
      <div className="poster">
        <div className="poster__head">
          <Sparkle size={26} /><Logo /><Sparkle size={20} color="#ff5fa8" />
        </div>
        <motion.h1 className="poster__title" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 120 }}>
          แล้วมาเจอกัน!
        </motion.h1>
        {custom ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={custom} alt="ภาพทีม พ.แพะ พาเฮ 2027" className="poster__img" />
        ) : (
          <div className="poster__team">
            {team.map((m, i) => (
              <motion.figure
                key={m.id}
                className="poster__member"
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 + i * 0.05 }}
              >
                <Portrait art={m.art} photo={m.photo} alt={"พ. " + m.character} />
                <figcaption>พ. {m.character}</figcaption>
              </motion.figure>
            ))}
          </div>
        )}
        <div className="poster__goats">
          <LiveGoat size={96} hat="party" prop="gift" moveKind="dance" />
          <LiveGoat size={112} outfit="tux" hat="crown" prop="trophy" mood="laugh" moveKind="hop" delay={0.2} />
          <LiveGoat size={96} prop="flag" mood="wink" moveKind="dance" flip delay={0.4} />
        </div>
        <dl className="poster__facts">
          <div><dt>วันที่</dt><dd>{event.dateText}</dd></div>
          <div><dt>สถานที่</dt><dd>{event.venue}</dd></div>
        </dl>
        <ul className="poster__sched">
          {event.schedule.map((s, i) => <li key={i}><b>{s.time}</b><span>{s.title}</span></li>)}
        </ul>
        <p className="poster__tag">พี่ให้ พี่ลุ้น พี่รวย!</p>
      </div>
      <div className="finale__btns">
        <BigButton variant="ghost" onClick={() => c.go(3)}>ดูรายละเอียดงาน</BigButton>
        {inDraw ? (
          <BigButton variant="pink" onClick={() => c.go(canReveal ? 7 : 6)}>{canReveal ? "ดูผลจับฉลากของฉัน" : "ห้องรอลุ้น"}</BigButton>
        ) : null}
        <BigButton variant="ghost" onClick={() => c.go(2)}>กลับไปที่บัตรเชิญ</BigButton>
      </div>
      <GoatParade count={5} speed={12} />
    </section>
  );
}
