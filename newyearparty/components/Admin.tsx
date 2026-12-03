"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MatchCheck } from "@/lib/derange";
import type { EventSettings, LibraryItem } from "@/lib/seed";
import { api, ApiError, type Phase } from "./api";
import { Portrait } from "./Art";
import { Goat } from "./Goat";

type AMember = {
  id: string; nickname: string; character: string; costume: string; photo: string | null; art: string | null;
  pin: string; token: string; sort: number; locked: boolean;
  inviteOpenedAt: string | null; rsvp: "yes" | "no" | null; rsvpAt: string | null;
  drawOpt: "in" | "out" | null; drawOptAt: string | null; resultViewedAt: string | null;
  matched: boolean; participant: boolean;
};
type BudgetRow = { id: string; kind: "income" | "plan" | "expense"; label: string; amount: number; category: string | null; note: string | null; spent_on: string | null; sort: number };
type AuditRow = { id: string; at: string; actor: string; action: string; detail: Record<string, unknown> | null };
type State = {
  members: AMember[];
  counts: { total: number; opened: number; yes: number; no: number; drawIn: number; drawOut: number; noReply: number; viewed: number };
  phase: Phase; participants: number; generatedAt: string | null; check: MatchCheck | null;
  event: EventSettings; library: LibraryItem[]; uploads: { url: string; type: string; at: string }[];
  audit: AuditRow[]; budget: BudgetRow[];
};
type Tab = "overview" | "members" | "event" | "draw" | "budget" | "log";

const PHASE_TH: Record<Phase, string> = {
  open: "เปิดรับสมัคร", closed: "ปิดรับสมัคร", matched: "สร้าง Matching แล้ว", revealing: "เปิดให้จับฉลาก", ended: "ปิดระบบจับฉลาก",
};
const baht = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 2 }) + " บาท";
const when = (d: string | null) => (d ? new Date(d).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "short", timeStyle: "short" }) : "—");

// Shrinks an image in the browser before upload (max 1000 px, JPEG).
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const s = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  cv.getContext("2d")?.drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise(res => cv.toBlob(b => res(b ?? file), "image/jpeg", 0.86));
}
async function upload(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", await shrink(file), "upload.jpg");
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd, credentials: "same-origin" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "อัปโหลดไม่สำเร็จ");
  return d.url as string;
}

export default function Admin() {
  const [st, setSt] = useState<State | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);

  const say = useCallback((t: string, bad = false) => { setMsg({ t, bad }); setTimeout(() => setMsg(null), 4000); }, []);
  const load = useCallback(async () => {
    try { setSt(await api<State>("/api/admin/state")); setAuthed(true); }
    catch (e) { if (e instanceof ApiError && e.status === 401) setAuthed(false); else say(e instanceof Error ? e.message : "โหลดไม่สำเร็จ", true); }
  }, [say]);
  useEffect(() => { void load(); }, [load]);

  // Runs an admin call, reports the outcome, reloads the dashboard.
  const run = useCallback(async (path: string, init: RequestInit & { json?: unknown }, ok?: string) => {
    try { await api(path, init); if (ok) say(ok); await load(); return true; }
    catch (e) { say(e instanceof Error ? e.message : "ไม่สำเร็จ", true); if (e instanceof ApiError && e.status === 401) setAuthed(false); return false; }
  }, [load, say]);

  if (authed === false) return <Login onIn={() => void load()} />;
  if (!st) return <div className="adm adm--boot">กำลังโหลด…</div>;

  const tabs: [Tab, string][] = [["overview", "ภาพรวม"], ["members", "สมาชิก"], ["event", "ข้อมูลงาน"], ["draw", "จับฉลาก"], ["budget", "งบประมาณ"], ["log", "Audit Log"]];
  return (
    <div className="adm">
      <header className="adm__bar">
        <div className="adm__brand"><Goat size={40} hat="crown" /><b>พ.แพะ พาเฮ 2027</b><span>ทีมจัดงาน</span></div>
        <nav className="adm__tabs">
          {tabs.map(([k, l]) => <button key={k} type="button" className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{l}</button>)}
        </nav>
        <button type="button" className="abtn abtn--ghost" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); setAuthed(false); }}>ออกจากระบบ</button>
      </header>
      <main className="adm__main">
        {tab === "overview" ? <Overview st={st} /> :
          tab === "members" ? <Members st={st} run={run} say={say} /> :
          tab === "event" ? <EventEditor st={st} run={run} say={say} /> :
          tab === "draw" ? <Draw st={st} run={run} /> :
          tab === "budget" ? <Budget st={st} run={run} /> :
          <Log rows={st.audit} />}
      </main>
      {msg ? <div className={"toast" + (msg.bad ? " toast--bad" : "")} role="status">{msg.t}</div> : null}
    </div>
  );
}

function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [badLink, setBadLink] = useState(false);
  useEffect(() => {
    api<{ password: boolean }>("/api/admin/login").then(r => setHasPassword(r.password)).catch(() => {});
    const q = new URLSearchParams(location.search).get("e");
    if (q) { setBadLink(true); history.replaceState(null, "", "/admin"); }
  }, []);
  return (
    <div className="adm adm--login">
      <div className="acard login">
        <Goat size={110} outfit="suit" glasses="round" prop="laptop" />
        <h1>ทีมจัดงาน พ.แพะ พาเฮ</h1>
        {badLink ? <p className="aerr">ลิงก์ผู้ดูแลนี้ใช้ไม่ได้ ลองคัดลอกใหม่อีกครั้ง</p> : null}
        <p>เปิด <b>ลิงก์ผู้ดูแล</b> เพื่อเข้าหน้านี้ ไม่ต้องใช้รหัสผ่าน</p>
        <ol className="login__steps">
          <li>เปิด Firebase Console → Firestore Database</li>
          <li>เลือก collection <code>meta</code> → document <code>secret</code></li>
          <li>คัดลอกค่า <code>admin_link_path</code> (ขึ้นต้นด้วย /a/…) ต่อท้ายที่อยู่เว็บนี้ แล้วเปิดในเบราว์เซอร์</li>
        </ol>
        <p className="amuted">ลิงก์นี้ใช้ได้ 30 วันต่อเครื่อง ห้ามส่งในกลุ่ม LINE ที่มีผู้ร่วมงานคนอื่น ถ้าลิงก์หลุด ลบช่อง admin_key ใน Firestore แล้วระบบจะออกลิงก์ใหม่ให้</p>
        {hasPassword ? (
          <form className="login__pw" onSubmit={async e => {
            e.preventDefault(); setBusy(true); setErr("");
            try { await api("/api/admin/login", { json: { password: pw } }); onIn(); }
            catch (x) { setErr(x instanceof Error ? x.message : "เข้าสู่ระบบไม่สำเร็จ"); }
            finally { setBusy(false); }
          }}>
            <label className="afield"><span>หรือใช้รหัสผ่านผู้ดูแล</span>
              <input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} />
            </label>
            {err ? <p className="aerr">{err}</p> : null}
            <button className="abtn" disabled={busy || !pw}>เข้าสู่ระบบ</button>
          </form>
        ) : null}
      </div>
    </div>
  );
}

function Overview({ st }: { st: State }) {
  const c = st.counts;
  const tiles = [
    ["สมาชิกทั้งหมด", c.total], ["เปิดบัตรเชิญแล้ว", c.opened], ["ยืนยันเข้าร่วม", c.yes], ["ไม่เข้าร่วม", c.no],
    ["ร่วมจับฉลาก", c.drawIn], ["ไม่ร่วมจับฉลาก", c.drawOut], ["ยังไม่ตอบ", c.noReply], ["เปิดผลแล้ว", c.viewed],
  ] as const;
  return (
    <section>
      <h2>ภาพรวม</h2>
      <p className="amuted">สถานะจับฉลาก: <b className={"pill pill--" + st.phase}>{PHASE_TH[st.phase]}</b></p>
      <div className="tiles">{tiles.map(([l, n]) => <div key={l} className="tile"><b>{n}</b><span>{l}</span></div>)}</div>
      <h3>ยังไม่ตอบกลับ</h3>
      <p>{st.members.filter(m => !m.rsvp).map(m => m.nickname).join(", ") || "ตอบครบทุกคนแล้ว"}</p>
      <h3>ยังไม่เลือกเรื่องแลกของขวัญ</h3>
      <p>{st.members.filter(m => !m.drawOpt).map(m => m.nickname).join(", ") || "เลือกครบทุกคนแล้ว"}</p>
      <a className="abtn" href="/api/admin/export">ดาวน์โหลด CSV สถานะสมาชิก</a>
    </section>
  );
}

type Run = (path: string, init: RequestInit & { json?: unknown }, ok?: string) => Promise<boolean>;

function ImagePick({ label, value, st, onPick, say }: {
  label: string; value: string | null; st: State; onPick: (url: string | null) => void; say: (t: string, bad?: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => {
    const o: { url: string; label: string }[] = [];
    st.library.forEach(l => {
      o.push({ url: l.photo, label: `${l.id} ภาพจริง (${l.costume})` });
      if (l.character) o.push({ url: l.character, label: `${l.id} ภาพแต่งชุด ${l.costume}` });
    });
    st.uploads.forEach((u, i) => o.push({ url: u.url, label: `อัปโหลด #${st.uploads.length - i} (${when(u.at)})` }));
    return o;
  }, [st]);
  return (
    <div className="imgpick">
      <span className="imgpick__l">{label}</span>
      <div className="imgpick__row">
        <div className="imgpick__thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" /> : <span>ไม่มีภาพ</span>}
        </div>
        <div className="imgpick__ctl">
          <select value={options.some(o => o.url === value) ? value ?? "" : ""} onChange={e => onPick(e.target.value || null)}>
            <option value="">— ไม่มีภาพ / เลือกจากคลัง —</option>
            {options.map(o => <option key={o.url} value={o.url}>{o.label}</option>)}
          </select>
          <label className="abtn abtn--ghost abtn--sm">
            {busy ? "กำลังอัปโหลด…" : "อัปโหลดภาพใหม่"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e => {
              const f = e.target.files?.[0]; e.target.value = "";
              if (!f) return;
              setBusy(true);
              try { onPick(await upload(f)); } catch (x) { say(x instanceof Error ? x.message : "อัปโหลดไม่สำเร็จ", true); }
              finally { setBusy(false); }
            }} />
          </label>
        </div>
      </div>
    </div>
  );
}

function Members({ st, run, say }: { st: State; run: Run; say: (t: string, bad?: boolean) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [nn, setNn] = useState("");
  const locked = !["open", "closed"].includes(st.phase);
  const origin = typeof window === "undefined" ? "" : location.origin;
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); say("คัดลอกแล้ว"); } catch { say("คัดลอกไม่ได้ กดค้างที่ข้อความแล้วคัดลอกเอง", true); } };

  return (
    <section>
      <h2>สมาชิก ({st.members.length})</h2>
      <p className="amuted">เลือกภาพให้ตรงกับชื่อ: ภาพจริงอยู่ในคลัง s01–s18 · สมาชิกที่ยังไม่มีภาพจะแสดงเป็นป้าย “พ.” ระบบไม่สร้างใบหน้าขึ้นเอง</p>
      <form className="arow" onSubmit={async e => { e.preventDefault(); if (await run("/api/admin/members", { json: { nickname: nn } }, "เพิ่มสมาชิกแล้ว")) setNn(""); }}>
        <input placeholder="ชื่อเล่นสมาชิกใหม่" value={nn} onChange={e => setNn(e.target.value)} />
        <button className="abtn" disabled={!nn.trim()}>เพิ่มสมาชิก</button>
      </form>
      <div className="mlist">
        {st.members.map(m => (
          <article key={m.id} className={"mrow" + (open === m.id ? " is-open" : "")}>
            <button type="button" className="mrow__head" onClick={() => setOpen(open === m.id ? null : m.id)}>
              <Portrait art={m.art} photo={m.photo} alt="" className="portrait--xs" />
              <span className="mrow__name"><b>{m.nickname}</b><small>พ. {m.character}</small></span>
              <span className="mrow__pills">
                <i className={"pill " + (m.inviteOpenedAt ? "pill--ok" : "")}>{m.inviteOpenedAt ? "เปิดแล้ว" : "ยังไม่เปิด"}</i>
                <i className={"pill " + (m.rsvp === "yes" ? "pill--ok" : m.rsvp === "no" ? "pill--no" : "")}>{m.rsvp === "yes" ? "มางาน" : m.rsvp === "no" ? "ไม่มา" : "ยังไม่ตอบ"}</i>
                <i className={"pill " + (m.drawOpt === "in" ? "pill--ok" : m.drawOpt === "out" ? "pill--no" : "")}>{m.drawOpt === "in" ? "ร่วมจับ" : m.drawOpt === "out" ? "ไม่จับ" : "จับ?"}</i>
                {m.participant ? <i className="pill pill--gold">{m.resultViewedAt ? "ดูผลแล้ว" : "ใน Matching"}</i> : null}
                {m.locked ? <i className="pill pill--no">PIN ถูกล็อก</i> : null}
              </span>
            </button>
            {open === m.id ? <MemberEdit m={m} st={st} run={run} say={say} copy={copy} origin={origin} drawLocked={locked} /> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function MemberEdit({ m, st, run, say, copy, origin, drawLocked }: {
  m: AMember; st: State; run: Run; say: (t: string, bad?: boolean) => void; copy: (t: string) => void; origin: string; drawLocked: boolean;
}) {
  const [f, setF] = useState({ nickname: m.nickname, character: m.character, costume: m.costume, photo: m.photo, art: m.art });
  const path = "/api/admin/members/" + m.id;
  const link = origin + "/i/" + m.token;
  const invite = `บัตรเชิญ พ.แพะ พาเฮ 2027 ของ ${m.nickname}\n${link}\n(หรือเลือกชื่อแล้วใส่ PIN ${m.pin})`;
  return (
    <div className="medit">
      <div className="agrid">
        <label className="afield"><span>ชื่อเล่น</span><input value={f.nickname} onChange={e => setF({ ...f, nickname: e.target.value })} /></label>
        <label className="afield"><span>ชื่อตัวละคร (ต่อจาก “พ. ”)</span><input value={f.character} onChange={e => setF({ ...f, character: e.target.value })} /></label>
        <label className="afield"><span>ชุดธีม พ.</span><input value={f.costume} onChange={e => setF({ ...f, costume: e.target.value })} /></label>
      </div>
      <div className="agrid">
        <ImagePick label="ภาพจริง" value={f.photo} st={st} say={say} onPick={u => setF({ ...f, photo: u })} />
        <ImagePick label="ภาพแต่งชุด (ตัวละคร)" value={f.art} st={st} say={say} onPick={u => setF({ ...f, art: u })} />
      </div>
      <div className="arow">
        <button type="button" className="abtn" onClick={() => run(path, { method: "PATCH", json: f }, "บันทึกแล้ว")}>บันทึก</button>
      </div>
      <div className="medit__access">
        <div><span className="amuted">PIN</span> <b className="mono">{m.pin}</b></div>
        <div className="medit__link"><span className="amuted">ลิงก์ส่วนตัว</span> <code>{link}</code></div>
        <div className="arow">
          <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => copy(invite)}>คัดลอกข้อความส่ง LINE</button>
          <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => confirm("สุ่ม PIN ใหม่ให้ " + m.nickname + "?") && run(path + "/reset-pin", { json: { what: "pin" } }, "ออก PIN ใหม่แล้ว")}>สุ่ม PIN ใหม่</button>
          <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => confirm("ออกลิงก์ใหม่? ลิงก์เดิมจะใช้ไม่ได้") && run(path + "/reset-pin", { json: { what: "token" } }, "ออกลิงก์ใหม่แล้ว")}>ออกลิงก์ใหม่</button>
          {m.locked ? <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => run(path, { method: "PATCH", json: { unlock: true } }, "ปลดล็อกแล้ว")}>ปลดล็อก PIN</button> : null}
        </div>
      </div>
      <div className="arow">
        <label className="afield afield--inline"><span>แก้สถานะตอบรับ</span>
          <select value={m.rsvp ?? ""} onChange={e => run(path, { method: "PATCH", json: { rsvp: e.target.value || null } }, "บันทึกแล้ว")}>
            <option value="">ยังไม่ตอบ</option><option value="yes">เข้าร่วม</option><option value="no">ไม่เข้าร่วม</option>
          </select>
        </label>
        <label className="afield afield--inline"><span>แก้สถานะจับฉลาก</span>
          <select disabled={drawLocked} value={m.drawOpt ?? ""} onChange={e => run(path, { method: "PATCH", json: { drawOpt: e.target.value || null } }, "บันทึกแล้ว")}>
            <option value="">ยังไม่ตอบ</option><option value="in">ร่วม</option><option value="out">ไม่ร่วม</option>
          </select>
        </label>
      </div>
      <p className="amuted">ตอบรับ {when(m.rsvpAt)} · เลือกจับฉลาก {when(m.drawOptAt)} · เปิดบัตร {when(m.inviteOpenedAt)}</p>
      <button type="button" className="abtn abtn--danger abtn--sm" onClick={() => confirm("ลบ " + m.nickname + " ออกจากระบบ?") && run(path, { method: "DELETE" }, "ลบแล้ว")}>ลบสมาชิก</button>
    </div>
  );
}

const lines = (s: string) => s.split("\n").map(x => x.trim()).filter(Boolean);

function EventEditor({ st, run, say }: { st: State; run: Run; say: (t: string, bad?: boolean) => void }) {
  const [e, setE] = useState<EventSettings>(st.event);
  const set = <K extends keyof EventSettings>(k: K, v: EventSettings[K]) => setE({ ...e, [k]: v });
  const imageKeys = [
    ...["meeting", "break", "opening", "dinner", "party"].map(s => ["scene_" + s, "ภาพช่วง " + s]),
    ...["costume", "lucky", "games", "gift"].map(a => ["activity_" + a, "ภาพกิจกรรม " + a]),
    ["finale", "ภาพทีมหน้าสุดท้าย"],
  ];
  return (
    <section>
      <h2>ข้อมูลงาน</h2>
      <p className="amuted">แก้แล้วกดบันทึก หน้าเว็บของทุกคนจะเปลี่ยนทันที ไม่ต้องแก้โค้ด</p>
      <div className="agrid">
        <label className="afield"><span>วันที่</span><input value={e.dateText} onChange={x => set("dateText", x.target.value)} /></label>
        <label className="afield"><span>สถานที่</span><input value={e.venue} onChange={x => set("venue", x.target.value)} /></label>
        <label className="afield"><span>ข้อความปิดรับสมัคร</span><input value={e.closeAtText} onChange={x => set("closeAtText", x.target.value)} /></label>
        <label className="afield"><span>ของขวัญขั้นต่ำ (บาท)</span><input type="number" min={0} value={e.minGift} onChange={x => set("minGift", Number(x.target.value))} /></label>
      </div>
      <label className="afield"><span>ประกาศ</span><textarea rows={2} value={e.announcement} onChange={x => set("announcement", x.target.value)} /></label>

      <h3>กำหนดการ</h3>
      {e.schedule.map((s, i) => (
        <div key={i} className="arow">
          <input className="w-time" value={s.time} onChange={x => set("schedule", e.schedule.map((y, j) => j === i ? { ...y, time: x.target.value } : y))} />
          <input value={s.title} onChange={x => set("schedule", e.schedule.map((y, j) => j === i ? { ...y, title: x.target.value } : y))} />
          <select value={s.scene} onChange={x => set("schedule", e.schedule.map((y, j) => j === i ? { ...y, scene: x.target.value as typeof s.scene } : y))}>
            <option value="meeting">ประชุม</option><option value="break">พักเบรก</option><option value="opening">เปิดงาน</option><option value="dinner">อาหาร</option><option value="party">ปาร์ตี้</option>
          </select>
          <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => set("schedule", e.schedule.filter((_, j) => j !== i))}>ลบ</button>
        </div>
      ))}
      <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => set("schedule", [...e.schedule, { time: "", title: "", scene: "party" }])}>+ เพิ่มช่วงเวลา</button>

      <h3>กิจกรรม</h3>
      {e.activities.map((a, i) => (
        <div key={i} className="acard">
          <input value={a.title} onChange={x => set("activities", e.activities.map((y, j) => j === i ? { ...y, title: x.target.value } : y))} />
          <textarea rows={2} value={a.body} onChange={x => set("activities", e.activities.map((y, j) => j === i ? { ...y, body: x.target.value } : y))} />
          <textarea rows={3} placeholder="รายการย่อย บรรทัดละรายการ" value={(a.items ?? []).join("\n")} onChange={x => set("activities", e.activities.map((y, j) => j === i ? { ...y, items: x.target.value.split("\n") } : y))} />
        </div>
      ))}

      <h3>กติกา (บรรทัดละข้อ · ใช้ {"{min}"} แทนราคาขั้นต่ำ)</h3>
      <textarea rows={8} value={e.rules.join("\n")} onChange={x => set("rules", x.target.value.split("\n"))} />
      <h3>ไอเดียของขวัญ (บรรทัดละรายการ)</h3>
      <textarea rows={5} value={e.giftExamples.join("\n")} onChange={x => set("giftExamples", x.target.value.split("\n"))} />

      <h3>ภาพประกอบหน้าเว็บ (ไม่บังคับ)</h3>
      <p className="amuted">ถ้าไม่ใส่ จะใช้ภาพแพะการ์ตูนที่วาดไว้แล้ว ห้ามใช้ภาพที่มีชื่อเขียนอยู่บนภาพ</p>
      <div className="agrid">
        {imageKeys.map(([k, l]) => (
          <ImagePick key={k} label={l} value={e.images[k] ?? null} st={st} say={say}
            onPick={u => { const im = { ...e.images }; if (u) im[k] = u; else delete im[k]; set("images", im); }} />
        ))}
      </div>
      <div className="asticky">
        <button type="button" className="abtn" onClick={() => run("/api/admin/event", {
          method: "PUT",
          json: {
            ...e,
            rules: lines(e.rules.join("\n")),
            giftExamples: lines(e.giftExamples.join("\n")),
            activities: e.activities.map(a => ({ ...a, items: lines((a.items ?? []).join("\n")) })),
          },
        }, "บันทึกข้อมูลงานแล้ว")}>บันทึกข้อมูลงาน</button>
        <button type="button" className="abtn abtn--ghost" onClick={() => setE(st.event)}>ยกเลิกการแก้ไข</button>
      </div>
    </section>
  );
}

function Draw({ st, run }: { st: State; run: Run }) {
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const act = (action: string, ok: string, extra?: object) => run("/api/admin/draw", { json: { action, ...extra } }, ok);
  const ready = st.members.filter(m => m.drawOpt === "in");
  const c = st.check;
  return (
    <section>
      <h2>ระบบจับฉลาก</h2>
      <ol className="phases">
        {(["open", "closed", "matched", "revealing", "ended"] as Phase[]).map(p => <li key={p} className={p === st.phase ? "is-on" : ""}>{PHASE_TH[p]}</li>)}
      </ol>
      <p>ผู้ประสงค์ร่วมจับฉลาก: <b>{ready.length}</b> คน{st.participants ? <> · ล็อกใน Matching: <b>{st.participants}</b> คน ({when(st.generatedAt)})</> : null}</p>
      <div className="arow">
        <button type="button" className="abtn" disabled={st.phase !== "closed" || st.participants > 0} onClick={() => act("open", "เปิดรับสมัครแล้ว")}>เปิดรับสมัคร</button>
        <button type="button" className="abtn" disabled={st.phase !== "open"} onClick={() => confirm("ปิดรับสมัคร? สมาชิกจะเปลี่ยนใจเรื่องจับฉลากไม่ได้") && act("close", "ปิดรับสมัครแล้ว")}>ปิดรับสมัคร</button>
        <button type="button" className="abtn" disabled={st.phase !== "closed" || ready.length < 2} onClick={() => confirm(`สร้าง Matching สำหรับ ${ready.length} คน? รายชื่อจะถูกล็อก`) && act("generate", "สร้าง Matching แล้ว")}>Generate Matching</button>
        <button type="button" className="abtn abtn--pink" disabled={!["matched", "ended"].includes(st.phase)} onClick={() => act("reveal", "เปิดให้สมาชิกจับฉลากแล้ว")}>เปิดให้จับฉลาก</button>
        <button type="button" className="abtn" disabled={st.phase !== "revealing"} onClick={() => confirm("ปิดระบบจับฉลาก? คนที่ยังไม่เปิดผลจะเปิดไม่ได้") && act("end", "ปิดระบบจับฉลากแล้ว")}>ปิดระบบ</button>
      </div>

      <h3>ตรวจสอบ Matching (ไม่แสดงชื่อ)</h3>
      {c ? (
        <ul className={"check " + (c.ok ? "check--ok" : "check--bad")}>
          <li>{c.ok ? "ถูกต้องครบทุกเงื่อนไข" : "พบปัญหา! ต้อง Reset แล้วสร้างใหม่"}</li>
          <li>ผู้ร่วม {c.participants} คน · คู่ {c.pairs} คู่</li>
          <li>จับได้ตัวเอง: {c.selfMatches} · ผู้รับซ้ำ: {c.duplicateReceivers}</li>
          <li>ไม่มีผู้รับ: {c.missingGivers} · ไม่มีคนให้: {c.missingReceivers} · คนนอกรายชื่อ: {c.strangers}</li>
        </ul>
      ) : <p className="amuted">ยังไม่มี Matching</p>}
      <p className="amuted">ระบบนี้ไม่แสดงว่าใครได้ใคร แม้แต่ผู้ดูแล สมาชิกแต่ละคนเห็นได้เฉพาะผลของตัวเอง</p>

      <div className="acard danger">
        <h3>Reset Matching</h3>
        <p>ลบผลจับคู่ทั้งหมด ล้างสถานะ “เปิดผลแล้ว” และกลับไปที่ “ปิดรับสมัคร” บันทึกลง Audit Log</p>
        <label className="afield"><span>เหตุผล</span><input value={reason} onChange={e => setReason(e.target.value)} placeholder="เช่น มีสมาชิกขอถอนตัว" /></label>
        <label className="afield"><span>พิมพ์ RESET เพื่อยืนยัน</span><input value={confirmText} onChange={e => setConfirmText(e.target.value)} /></label>
        <button type="button" className="abtn abtn--danger" disabled={confirmText !== "RESET" || !reason.trim() || st.participants === 0}
          onClick={async () => { if (await act("reset", "Reset แล้ว", { confirm: confirmText, reason })) { setConfirmText(""); setReason(""); } }}>Reset Matching</button>
      </div>
    </section>
  );
}

function Budget({ st, run }: { st: State; run: Run }) {
  const [f, setF] = useState({ kind: "expense", label: "", amount: "", category: "", note: "", spentOn: "" });
  const rows = st.budget;
  const sum = (k: string) => rows.filter(r => r.kind === k).reduce((a, r) => a + r.amount, 0);
  const income = sum("income"), plan = sum("plan"), spent = sum("expense");
  const plans = rows.filter(r => r.kind === "plan");
  const spentBy = (label: string) => rows.filter(r => r.kind === "expense" && r.category === label).reduce((a, r) => a + r.amount, 0);
  const KIND = { income: "รายรับ", plan: "แผนใช้จ่าย", expense: "ใช้จ่ายจริง" } as const;
  return (
    <section>
      <h2>งบประมาณ (เฉพาะทีมจัดงาน)</h2>
      <div className="tiles">
        <div className="tile"><b>{baht(income)}</b><span>รายรับรวม</span></div>
        <div className="tile"><b>{baht(plan)}</b><span>แผนใช้จ่าย</span></div>
        <div className="tile"><b>{baht(spent)}</b><span>ใช้จริงแล้ว</span></div>
        <div className={"tile" + (income - spent < 0 ? " tile--bad" : "")}><b>{baht(income - spent)}</b><span>คงเหลือ</span></div>
      </div>
      {income !== plan ? <p className="amuted">แผน{plan > income ? "เกิน" : "ต่ำกว่า"}รายรับ {baht(Math.abs(income - plan))}</p> : null}
      <h3>แผน vs ใช้จริง</h3>
      <table className="atable">
        <thead><tr><th>หมวด</th><th>แผน</th><th>ใช้จริง</th><th>เหลือ</th></tr></thead>
        <tbody>{plans.map(p => { const s = spentBy(p.label); return <tr key={p.id}><td>{p.label}</td><td>{baht(p.amount)}</td><td>{baht(s)}</td><td className={p.amount - s < 0 ? "neg" : ""}>{baht(p.amount - s)}</td></tr>; })}</tbody>
      </table>
      <h3>รายการทั้งหมด</h3>
      <table className="atable">
        <thead><tr><th>ประเภท</th><th>รายการ</th><th>จำนวน</th><th>หมวด / หมายเหตุ</th><th /></tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <td>{KIND[r.kind]}</td><td>{r.label}</td>
              <td><input className="w-num" type="number" defaultValue={r.amount} onBlur={e => Number(e.target.value) !== r.amount && run("/api/admin/budget/" + r.id, { method: "PATCH", json: { ...r, spentOn: r.spent_on, amount: Number(e.target.value) } }, "บันทึกแล้ว")} /></td>
              <td>{[r.category, r.note, r.spent_on].filter(Boolean).join(" · ")}</td>
              <td><button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => confirm("ลบรายการ " + r.label + "?") && run("/api/admin/budget/" + r.id, { method: "DELETE" }, "ลบแล้ว")}>ลบ</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="acard" onSubmit={async e => {
        e.preventDefault();
        if (await run("/api/admin/budget", { json: { ...f, amount: Number(f.amount) } }, "เพิ่มรายการแล้ว")) setF({ ...f, label: "", amount: "", note: "" });
      }}>
        <h3>เพิ่มรายการ</h3>
        <div className="agrid">
          <label className="afield"><span>ประเภท</span><select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="expense">ใช้จ่ายจริง</option><option value="plan">แผนใช้จ่าย</option><option value="income">รายรับ</option></select></label>
          <label className="afield"><span>รายการ</span><input value={f.label} onChange={e => setF({ ...f, label: e.target.value })} /></label>
          <label className="afield"><span>จำนวน (บาท)</span><input type="number" min={0} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></label>
          {f.kind === "expense" ? (
            <label className="afield"><span>หมวดในแผน</span><select value={f.category} onChange={e => setF({ ...f, category: e.target.value })}><option value="">—</option>{plans.map(p => <option key={p.id} value={p.label}>{p.label}</option>)}</select></label>
          ) : null}
          <label className="afield"><span>วันที่</span><input type="date" value={f.spentOn} onChange={e => setF({ ...f, spentOn: e.target.value })} /></label>
          <label className="afield"><span>หมายเหตุ</span><input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></label>
        </div>
        <button className="abtn" disabled={!f.label.trim() || f.amount === ""}>เพิ่ม</button>
      </form>
    </section>
  );
}

function Log({ rows }: { rows: AuditRow[] }) {
  return (
    <section>
      <h2>Audit Log (80 รายการล่าสุด)</h2>
      <table className="atable">
        <thead><tr><th>เวลา</th><th>ผู้ทำ</th><th>การกระทำ</th><th>รายละเอียด</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td>{when(r.at)}</td><td>{r.actor}</td><td>{r.action}</td><td className="mono">{r.detail ? JSON.stringify(r.detail) : ""}</td></tr>)}</tbody>
      </table>
    </section>
  );
}
