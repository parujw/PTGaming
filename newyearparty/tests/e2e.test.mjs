// End-to-end API test against a running server with a fresh database.
//   E2E_BASE_URL=http://localhost:3100 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 GCLOUD_PROJECT=demo-pgoat node --test tests/e2e.test.mjs
// Skipped when E2E_BASE_URL is not set. It changes data: never point it at the real event.
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.E2E_BASE_URL;
const EMU = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = process.env.GCLOUD_PROJECT || "demo-pgoat";

// The admin link key lives in Firestore meta/secret; read it straight from the emulator.
async function adminKey() {
  const r = await fetch(`http://${EMU}/v1/projects/${PROJECT}/databases/(default)/documents/meta/secret`, { headers: { Authorization: "Bearer owner" } });
  const d = await r.json();
  return d.fields.admin_key.stringValue;
}

function client() {
  let cookie = "";
  return async function call(path, { json, method, raw } = {}) {
    const res = await fetch(BASE + path, {
      method: method ?? (json !== undefined ? "POST" : "GET"),
      headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
      body: json !== undefined ? JSON.stringify(json) : undefined,
      redirect: "manual",
    });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) {
      const kv = c.split(";")[0];
      const name = kv.split("=")[0];
      cookie = [...cookie.split("; ").filter(x => x && !x.startsWith(name + "=")), kv].join("; ");
    }
    if (raw) return res;
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };
}

test("full flow: invite → rsvp → opt in → generate → reveal", { skip: !BASE || !EMU }, async () => {
  const admin = client();
  assert.equal((await admin("/api/admin/state")).status, 401);
  await client()("/api/public"); // first request creates the keys
  const bad = await admin("/a/wrong-key-1234567890", { raw: true });
  assert.ok((bad.headers.get("location") || "").includes("e=link"));
  assert.equal((await admin("/api/admin/state")).status, 401);
  assert.equal((await admin("/api/admin/login", { json: { password: "x" } })).status, 403);
  const ok = await admin("/a/" + (await adminKey()), { raw: true });
  assert.ok([302, 303, 307].includes(ok.status));
  let st = (await admin("/api/admin/state")).data;
  assert.equal(st.members.length, 17);
  assert.equal(st.phase, "open");

  const pub = (await client()("/api/public")).data;
  assert.equal(pub.members.length, 17);
  for (const m of pub.members) assert.ok(!("pin" in m) && !("token" in m), "public list leaks secrets");

  // wrong PIN is refused, right PIN signs in
  const m0 = st.members[0];
  const wrong = client();
  assert.equal((await wrong("/api/auth/login", { json: { memberId: m0.id, pin: m0.pin === "0000" ? "1111" : "0000" } })).status, 401);

  // sign everyone in: 12 join the draw, 3 opt out, 2 stay silent
  const people = [];
  for (const [i, m] of st.members.entries()) {
    const c = client();
    const r = i % 2 ? await c("/api/auth/login", { json: { memberId: m.id, pin: m.pin } }) : await c("/i/" + m.token, { raw: true }).then(x => ({ status: x.status }));
    assert.ok([200, 302, 303, 307].includes(r.status), "login " + m.nickname + " " + r.status);
    const me = await c("/api/me");
    assert.equal(me.status, 200);
    assert.equal(me.data.member.id, m.id);
    if (i < 15) {
      assert.equal((await c("/api/me/action", { json: { type: "rsvp", value: i === 3 ? "no" : "yes" } })).status, 200);
      assert.equal((await c("/api/me/action", { json: { type: "draw", value: i < 12 ? "in" : "out" } })).status, 200);
    }
    people.push({ m, c });
  }
  // revealing before the organizers open the stage is refused
  assert.equal((await people[0].c("/api/me/reveal", { json: {} })).status, 409);

  // generate needs closed sign-ups first
  assert.equal((await admin("/api/admin/draw", { json: { action: "generate" } })).status, 409);
  assert.equal((await admin("/api/admin/draw", { json: { action: "close" } })).status, 200);
  assert.equal((await people[0].c("/api/me/action", { json: { type: "draw", value: "out" } })).status, 409);
  const gen = await admin("/api/admin/draw", { json: { action: "generate" } });
  assert.equal(gen.status, 200);
  assert.equal(gen.data.check.ok, true);
  assert.equal(gen.data.check.participants, 12);
  assert.equal((await admin("/api/admin/draw", { json: { action: "generate" } })).status, 409);
  st = (await admin("/api/admin/state")).data;
  assert.equal(st.check.ok, true);
  assert.ok(!JSON.stringify(st).includes("receiver_id"), "admin state leaks who-got-whom");

  assert.equal((await admin("/api/admin/draw", { json: { action: "reveal" } })).status, 200);

  const received = new Map();
  for (const [i, p] of people.entries()) {
    const r = await p.c("/api/me/reveal", { json: {} });
    if (i < 12) {
      assert.equal(r.status, 200, p.m.nickname + " " + JSON.stringify(r.data));
      assert.notEqual(r.data.receiver.id, p.m.id, "drew self");
      assert.ok(!received.has(r.data.receiver.id), "duplicate receiver");
      received.set(r.data.receiver.id, p.m.id);
      assert.equal(r.data.first, true);
      const again = await p.c("/api/me/reveal", { json: {} });
      assert.equal(again.data.receiver.id, r.data.receiver.id, "result changed on refresh");
      assert.equal(again.data.first, false);
      assert.ok(!JSON.stringify(r.data).includes('"giver'), "reveal leaks others");
    } else {
      assert.equal(r.status, 403);
    }
  }
  assert.equal(received.size, 12);

  // reset needs the word RESET and a reason
  assert.equal((await admin("/api/admin/draw", { json: { action: "reset", confirm: "reset", reason: "x" } })).status, 400);
  assert.equal((await admin("/api/admin/draw", { json: { action: "reset", confirm: "RESET" } })).status, 400);
  assert.equal((await admin("/api/admin/draw", { json: { action: "reset", confirm: "RESET", reason: "ทดสอบระบบ" } })).status, 200);
  st = (await admin("/api/admin/state")).data;
  assert.equal(st.phase, "closed");
  assert.ok(st.audit.some(a => a.action === "draw_reset" && a.detail.reason === "ทดสอบระบบ"));

  // CSV export, budget, event edit
  const csv = await admin("/api/admin/export", { raw: true });
  assert.equal(csv.status, 200);
  assert.ok((await csv.text()).includes("ชื่อเล่น"));
  const b = await admin("/api/admin/budget", { json: { kind: "expense", label: "มัดจำสถานที่", amount: 5000, category: "สถานที่และอาหาร" } });
  assert.equal(b.status, 200);
  const ev = await admin("/api/admin/event", { method: "PUT", json: { venue: "ห้องประชุมใหญ่" } });
  assert.equal(ev.status, 200);
  assert.equal((await people[1].c("/api/me")).data.event.venue, "ห้องประชุมใหญ่");
  // members can't call admin APIs
  assert.equal((await people[1].c("/api/admin/state")).status, 401);
});
