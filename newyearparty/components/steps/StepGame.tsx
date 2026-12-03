"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, fullName, type PublicMember, type Reveal } from "../api";
import { Logo, Portrait, Sparkle } from "../Art";
import type { Ctx } from "../Journey";
import { sfx } from "../sound";
import { BigButton, LiveGoat, Marquee, StepHeader } from "../ui";

type Mode = "ready" | "spinning" | "result";

// Frame schedule for the slot: fast at first, braking hard at the end (cubic ease-out).
function buildSpin(pool: PublicMember[], receiver: PublicMember, steps: number): { seq: PublicMember[]; delays: number[] } {
  const seq: PublicMember[] = [];
  const src = pool.length ? pool : [receiver];
  for (let i = 0; i < steps - 1; i++) {
    let pick = src[Math.floor(Math.random() * src.length)];
    if (src.length > 2) {
      while (pick.id === seq[seq.length - 1]?.id || (i === steps - 2 && pick.id === receiver.id)) pick = src[Math.floor(Math.random() * src.length)];
    }
    seq.push(pick);
  }
  seq.push(receiver);
  const delays = seq.map((_, i) => 45 + 520 * Math.pow(i / (steps - 1), 3));
  return { seq, delays };
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

// Draws a shareable 1080×1350 card. Only the member's own result, on their own device.
async function makeCard(me: PublicMember, r: PublicMember): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  if (!g) return null;
  try { await document.fonts?.load("700 80px Kanit"); } catch {}
  const bg = g.createRadialGradient(W / 2, 520, 80, W / 2, 620, 900);
  bg.addColorStop(0, "#9b3fd9"); bg.addColorStop(0.55, "#4a1689"); bg.addColorStop(1, "#1c0638");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // stage rays
  g.save(); g.translate(W / 2, 560); g.globalAlpha = 0.12; g.fillStyle = "#ffcf3f";
  for (let i = 0; i < 18; i++) { g.rotate((Math.PI * 2) / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -900); g.lineTo(60, -900); g.closePath(); g.fill(); }
  g.restore();
  g.textAlign = "center";
  g.fillStyle = "#ffcf3f"; g.font = "700 64px Kanit, sans-serif";
  g.fillText("พ.แพะ พาเฮ 2027", W / 2, 120);
  g.fillStyle = "#ffffff"; g.font = "500 40px Kanit, sans-serif";
  g.fillText("พ. " + me.character + " ได้จับฉลากแลกของขวัญกับ", W / 2, 190);
  // frame with bulbs
  const fx = 190, fy = 240, fw = 700, fh = 820;
  g.fillStyle = "#ffcf3f"; roundRect(g, fx - 26, fy - 26, fw + 52, fh + 52, 48); g.fill();
  g.fillStyle = "#2a0b52"; roundRect(g, fx, fy, fw, fh, 30); g.fill();
  for (let i = 0; i < 26; i++) {
    const t = i / 26, per = 2 * (fw + fh) + 104;
    let d = t * per, x = fx - 13, y = fy - 13;
    const w2 = fw + 26, h2 = fh + 26;
    if (d < w2) x += d; else if ((d -= w2) < h2) { x += w2; y += d; } else if ((d -= h2) < w2) { x += w2 - d; y += h2; } else { d -= w2; y += h2 - d; }
    g.fillStyle = i % 2 ? "#ffffff" : "#ff5fa8"; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
  }
  const src = r.art || r.photo;
  const im = src ? await loadImg(src) : null;
  g.save(); roundRect(g, fx + 20, fy + 20, fw - 40, fh - 40, 22); g.clip();
  if (im) {
    const s = Math.max((fw - 40) / im.width, (fh - 40) / im.height);
    const iw = im.width * s, ih = im.height * s;
    g.drawImage(im, fx + 20 + (fw - 40 - iw) / 2, fy + 20 + (fh - 40 - ih) / 4, iw, ih);
  } else {
    g.fillStyle = "#ffcf3f"; g.font = "800 320px Kanit, sans-serif"; g.fillText("พ.", W / 2, fy + fh / 2 + 110);
  }
  g.restore();
  g.fillStyle = "#ff5fa8"; roundRect(g, 120, 1110, W - 240, 130, 65); g.fill();
  g.fillStyle = "#ffffff"; g.font = "800 72px Kanit, sans-serif";
  g.fillText(fullName(r), W / 2, 1200, W - 280);
  g.fillStyle = "#ffcf3f"; g.font = "500 34px Kanit, sans-serif";
  g.fillText("ความลับ! ห้ามบอกใครจนถึงวันงาน", W / 2, 1300);
  return new Promise(res => cv.toBlob(b => res(b), "image/png"));
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// STEP 07 — the game show. The server already decided the receiver; this only stages the reveal.
export function StepGame({ c }: { c: Ctx }) {
  const { me } = c;
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("ready");
  const [data, setData] = useState<Reveal | null>(null);
  const [shown, setShown] = useState<PublicMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const roster = data?.roster ?? c.members;

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const { celebrate, toast } = c;
  const land = useCallback((r: Reveal) => {
    setShown(r.receiver);
    setMode("result");
    sfx.boom(); sfx.fanfare();
    setTimeout(() => sfx.bleat(1.15), 250);
    celebrate({ fireworks: true, ms: 4000 });
  }, [celebrate]);

  const spin = useCallback((r: Reveal) => {
    clear();
    setMode("spinning");
    if (reduce) { timers.current.push(setTimeout(() => land(r), 600)); return; }
    const pool = r.roster.filter(p => p.id !== me.member.id);
    const { seq, delays } = buildSpin(pool, r.receiver, 46);
    const total = delays.reduce((a, b) => a + b, 0);
    sfx.drumroll(total / 1000);
    sfx.bleat(0.9);
    let t = 0;
    seq.forEach((p, i) => {
      t += delays[i];
      timers.current.push(setTimeout(() => { setShown(p); sfx.tick(i); }, t));
    });
    timers.current.push(setTimeout(() => land(r), t + 450));
  }, [land, me.member.id, reduce]);

  // Returning after a refresh: show the same, already locked result straight away.
  // Runs once on mount only, so it never cuts into a spin started on this screen.
  const resumed = useRef(me.canReveal && me.member.resultViewed);
  useEffect(() => {
    if (!resumed.current) return;
    let live = true;
    api<Reveal>("/api/me/reveal", { json: {} }).then(r => {
      if (!live) return;
      clear(); setData(r); setShown(r.receiver); setMode("result");
    }).catch(e => toast(e instanceof Error ? e.message : "โหลดผลไม่สำเร็จ"));
    return () => { live = false; };
  }, [toast]);

  async function start() {
    setBusy(true);
    try {
      const r = await api<Reveal>("/api/me/reveal", { json: {} });
      setData(r);
      spin(r);
      void c.refresh();
    } catch (e) {
      c.toast(e instanceof Error ? e.message : "เปิดผลไม่สำเร็จ");
      void c.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!data) return;
    setSaving(true);
    try {
      const blob = await makeCard(me.member, data.receiver);
      if (!blob) throw new Error("x");
      const file = new File([blob], "pgoat-2027-result.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: "พ.แพะ พาเฮ 2027" }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } catch {
      c.toast("บันทึกภาพไม่สำเร็จ ลองแคปหน้าจอแทนได้");
    } finally {
      setSaving(false);
    }
  }

  if (!me.inDraw) {
    return (
      <section className="game">
        <StepHeader n={7} title="เวทีจับฉลาก" />
        <p className="card waiting__msg">รอบนี้คุณไม่ได้อยู่ในรายชื่อผู้ร่วมแลกของขวัญ</p>
        <BigButton onClick={() => c.go(8)}>ไปหน้าสรุปงาน</BigButton>
      </section>
    );
  }

  const ringIdx = shown ? roster.findIndex(p => p.id === shown.id) : -1;

  return (
    <section className={"game game--" + mode}>
      <div className="game__top"><Logo compact /></div>
      <div className="game__stage">
        <div className="wheel" style={{ ["--n" as string]: roster.length }}>
          {roster.map((p, i) => (
            <div key={p.id} className={"wheel__seat" + (i === ringIdx && mode !== "ready" ? " is-hot" : "") + (p.id === me.member.id ? " is-me" : "")} style={{ ["--i" as string]: i }}>
              <Portrait art={p.art} photo={p.photo} alt="" />
            </div>
          ))}
        </div>
        <div className={"slot" + (mode === "spinning" ? " slot--spin" : "")}>
          <Marquee className={mode === "spinning" ? "bulbs--fast" : ""} />
          <div className="slot__win">
            {mode === "ready" ? (
              <div className="slot__idle">
                <span className="slot__q">?</span>
                <LiveGoat size={120} outfit="host" hat="crown" prop="mic" mood="wow" moveKind="dance" />
              </div>
            ) : shown ? (
              <Portrait art={shown.art} photo={shown.photo} alt={mode === "result" ? fullName(shown) : ""} className="portrait--slot" />
            ) : null}
          </div>
          <div className="slot__name" aria-live="polite">
            {mode === "ready" ? "ผู้รับของขวัญของคุณคือ…" : shown ? fullName(shown) : ""}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === "ready" ? (
          <motion.div key="ready" className="game__cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {me.canReveal ? (
              <>
                <BigButton variant="pink" busy={busy} onClick={start}>พ. พร้อมลุ้น!</BigButton>
                <p className="note">ผลถูกล็อกไว้แล้วตั้งแต่ทีมงานกดจับคู่ กดกี่ครั้งก็ได้คนเดิม</p>
              </>
            ) : (
              <>
                <p className="card waiting__msg">
                  {me.phase === "ended" ? "ปิดเวทีแล้ว ติดต่อทีมจัดงานหากยังไม่ได้ดูผล" : "ยังไม่เปิดเวที รอทีมงานส่งสัญญาณก่อนนะ"}
                </p>
                <BigButton variant="ghost" onClick={() => void c.refresh()}>เช็กอีกครั้ง</BigButton>
              </>
            )}
          </motion.div>
        ) : mode === "result" && data ? (
          <motion.div key="res" className="result card" initial={{ y: 40, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 140 }}>
            <p className="result__kicker"><Sparkle size={20} /> ยินดีด้วย! <Sparkle size={20} color="#ff5fa8" /></p>
            <h2 className="result__name">{fullName(data.receiver)}</h2>
            <p className="result__body">คือผู้รับของขวัญ พ. ของคุณ ห้ามบอกใครจนถึงวันงานนะ</p>
            <div className="result__btns">
              <BigButton busy={saving} onClick={save}>บันทึกภาพผลลัพธ์</BigButton>
              <BigButton variant="ghost" onClick={() => spin(data)}>ดูแอนิเมชันอีกครั้ง</BigButton>
              <BigButton variant="pink" onClick={() => c.go(8)}>ไปหน้าสรุปงาน</BigButton>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
