"use client";
import { motion } from "framer-motion";
import type { Activity } from "@/lib/seed";
import { Cash, GiftBox, GoldBar, Horse, Kart, Portrait, Sparkle } from "../Art";
import type { Ctx } from "../Journey";
import { BigButton, LiveGoat, StepHeader } from "../ui";

function Scene({ a, c }: { a: Activity; c: Ctx }) {
  const custom = c.me.event.images?.["activity_" + a.key];
  // eslint-disable-next-line @next/next/no-img-element
  if (custom) return <img src={custom} alt={a.title} className="act__img" />;
  if (a.key === "costume") {
    const models = c.members.filter(m => m.art).slice(0, 3);
    return (
      <div className="act__scene act__scene--runway">
        {models.length ? models.map((m, i) => (
          <motion.div key={m.id} className="act__model" initial={{ y: 30, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.15 }} viewport={{ once: true }}>
            <Portrait art={m.art} photo={m.photo} alt={"พ. " + m.character} className="portrait--sm" />
          </motion.div>
        )) : null}
        <LiveGoat size={92} outfit="tux" hat="crown" prop="trophy" moveKind="dance" />
      </div>
    );
  }
  if (a.key === "lucky") {
    return (
      <div className="act__scene act__scene--lucky">
        <motion.div animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 1.2, repeat: Infinity }}><GiftBox size={96} question /></motion.div>
        <GoldBar size={80} />
        <Cash size={80} />
        <LiveGoat size={86} hat="party" mood="wow" moveKind="hop" />
      </div>
    );
  }
  if (a.key === "games") {
    return (
      <div className="act__scene act__scene--games">
        <motion.div animate={{ x: [-6, 6, -6] }} transition={{ duration: 0.6, repeat: Infinity }}><Horse size={92} /></motion.div>
        <div className="cardfan" aria-hidden><span /><span /><span /></div>
        <motion.div animate={{ x: [6, -6, 6] }} transition={{ duration: 0.5, repeat: Infinity }}><Kart size={104} /></motion.div>
        <LiveGoat size={80} hat="helmet" prop="flag" moveKind="hop" />
      </div>
    );
  }
  return (
    <div className="act__scene act__scene--gift">
      <LiveGoat size={92} outfit="tux" prop="gift" moveKind="sway" />
      <Sparkle size={30} />
      <LiveGoat size={92} hat="party" prop="gift" mood="laugh" moveKind="sway" flip delay={0.3} />
    </div>
  );
}

// STEP 04 — four activity cards, each with its own goat scene.
export function StepActivities({ c }: { c: Ctx }) {
  return (
    <section className="acts">
      <StepHeader n={4} kicker="มีอะไรให้ลุ้นบ้าง" title="กิจกรรมสุดพิเศษ" />
      <div className="acts__grid">
        {c.me.event.activities.map((a, i) => (
          <motion.article
            key={a.key + i}
            className={"act card act--" + a.key}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
          >
            <Scene a={a} c={c} />
            <h3 className="act__title">{a.title}</h3>
            <p className="act__body">{a.body}</p>
            {a.items?.length ? (
              <ul className="act__items">{a.items.map(t => <li key={t}>{t}</li>)}</ul>
            ) : null}
          </motion.article>
        ))}
      </div>
      <BigButton onClick={() => c.go(5)}>ไปดูกติกาแลกของขวัญ</BigButton>
    </section>
  );
}
