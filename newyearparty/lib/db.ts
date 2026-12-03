import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp, type DocumentData, type Firestore, type Transaction } from "firebase-admin/firestore";
import { DEFAULT_EVENT, SEED_BUDGET, SEED_MEMBERS, type EventSettings } from "./seed";

// Firestore layout
//   members/{m01..}        one member (PIN, token, answers)
//   meta/event             event settings shown to members
//   meta/draw              { phase, participants[], generated_at }
//   matches/{giverId}      { receiver_id }   — only the server reads these
//   receivers/{receiverId} { giver_id }      — exists to make each receiver unique (create() fails on a duplicate)
//   auditLog/{auto}        { at, actor, action, detail }
//   budget/{auto}          { kind, label, amount, category, note, spent_on, sort }
//   assets/{uuid}          { content_type, bytes, created_at }   — organizer uploads (< 1 MB each)

declare global {
  // eslint-disable-next-line no-var
  var __fsReady: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __sessionSecret: string | undefined;
  // eslint-disable-next-line no-var
  var __adminKey: string | undefined;
}

export class ConfigError extends Error {}
export type DB = Firestore;
export type Phase = "open" | "closed" | "matched" | "revealing" | "ended";

function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  // 1) FIREBASE_SERVICE_ACCOUNT (JSON) for hosts outside Google, e.g. Vercel or local dev with a real project
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (sa) {
    let parsed: { project_id?: string; client_email?: string; private_key?: string };
    try {
      parsed = JSON.parse(sa.trim().startsWith("{") ? sa : Buffer.from(sa, "base64").toString());
    } catch {
      throw new ConfigError("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
    }
    return initializeApp({ credential: cert(parsed as never), projectId: parsed.project_id });
  }
  // 2) Firebase App Hosting / Cloud Run: credentials and project come from the environment.
  // 3) Emulator: FIRESTORE_EMULATOR_HOST + GCLOUD_PROJECT.
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId && !process.env.FIREBASE_CONFIG) {
    throw new ConfigError("Firebase is not configured (set FIREBASE_SERVICE_ACCOUNT, or deploy on Firebase App Hosting)");
  }
  return initializeApp(projectId ? { projectId } : undefined);
}

function store(): Firestore {
  const a = app();
  const fs = getFirestore(a);
  return fs;
}

export function randomPin(): string {
  const b = new Uint32Array(1);
  globalThis.crypto.getRandomValues(b);
  return String(b[0] % 10000).padStart(4, "0");
}
export function randomToken(): string {
  const b = new Uint8Array(12);
  globalThis.crypto.getRandomValues(b);
  return Buffer.from(b).toString("base64url");
}

// First run: create settings, the draw state, the 17 members and the budget, all in one transaction.
async function seed(fs: Firestore) {
  await fs.runTransaction(async tx => {
    const drawRef = fs.doc("meta/draw");
    if ((await tx.get(drawRef)).exists) return;
    tx.create(drawRef, { phase: "open", participants: [], generated_at: null, updated_at: FieldValue.serverTimestamp() });
    tx.set(fs.doc("meta/event"), { value: DEFAULT_EVENT, updated_at: FieldValue.serverTimestamp() });
    SEED_MEMBERS.forEach((m, i) => {
      const id = "m" + String(i + 1).padStart(2, "0");
      tx.create(fs.doc("members/" + id), {
        nickname: m.nickname, character_name: m.character, costume: "", photo_url: null, character_url: null,
        pin: randomPin(), token: randomToken(), sort: i + 1, pin_fails: 0, pin_locked_until: null,
        invite_opened_at: null, rsvp: null, rsvp_at: null, draw_opt: null, draw_opt_at: null, result_viewed_at: null,
        created_at: FieldValue.serverTimestamp(),
      });
    });
    SEED_BUDGET.forEach((r, i) => tx.create(fs.collection("budget").doc(), { kind: r.kind, label: r.label, amount: r.amount, category: null, note: null, spent_on: null, sort: i }));
  });
}

// Server-only keys, made once and kept in meta/secret (browsers can't read Firestore):
//   session      signs cookies (SESSION_SECRET env wins if set)
//   admin_key    the secret admin link /a/<admin_key>; organizers copy it from the Firebase Console
async function loadSecret(fs: Firestore) {
  const ref = fs.doc("meta/secret");
  const rand = (n: number) => { const b = new Uint8Array(n); globalThis.crypto.getRandomValues(b); return Buffer.from(b).toString("base64url"); };
  const v = await fs.runTransaction(async tx => {
    const cur = (await tx.get(ref)).data() ?? {};
    const next = { session: (cur.session as string) || rand(48), admin_key: (cur.admin_key as string) || rand(18) };
    if (next.session !== cur.session || next.admin_key !== cur.admin_key) {
      tx.set(ref, { ...next, admin_link_path: "/a/" + next.admin_key, note: "เปิด <เว็บไซต์>/a/<admin_key> เพื่อเข้าหน้าทีมจัดงาน ลบ admin_key เพื่อออกลิงก์ใหม่", updated_at: FieldValue.serverTimestamp() }, { merge: true });
    }
    return next;
  });
  globalThis.__sessionSecret = v.session;
  globalThis.__adminKey = v.admin_key;
}

export function sessionSecret(): string | undefined {
  return process.env.SESSION_SECRET || globalThis.__sessionSecret;
}
export function adminKey(): string | undefined {
  return globalThis.__adminKey;
}

export async function db(): Promise<Firestore> {
  const fs = store();
  if (!globalThis.__fsReady) {
    globalThis.__fsReady = seed(fs).then(() => loadSecret(fs)).catch(e => {
      globalThis.__fsReady = undefined;
      throw e;
    });
  }
  await globalThis.__fsReady;
  return fs;
}

// Firestore Timestamps → Date so the rest of the app (and JSON output) stays the same.
export function plain<T>(d: DocumentData): T {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) o[k] = v instanceof Timestamp ? v.toDate() : v;
  return o as T;
}

export async function getEvent(fs: Firestore, tx?: Transaction): Promise<EventSettings> {
  const ref = fs.doc("meta/event");
  const s = tx ? await tx.get(ref) : await ref.get();
  return { ...DEFAULT_EVENT, ...((s.data()?.value as Partial<EventSettings>) ?? {}) };
}

export type DrawState = { phase: Phase; participants: string[]; generated_at: Date | null };
export async function getDrawState(fs: Firestore, tx?: Transaction): Promise<DrawState> {
  const ref = fs.doc("meta/draw");
  const s = tx ? await tx.get(ref) : await ref.get();
  const d = plain<Partial<DrawState>>(s.data() ?? {});
  return { phase: d.phase ?? "open", participants: d.participants ?? [], generated_at: d.generated_at ?? null };
}

export function audit(fs: Firestore, actor: string, action: string, detail: Record<string, unknown> = {}, tx?: Transaction) {
  const ref = fs.collection("auditLog").doc();
  const row = { at: FieldValue.serverTimestamp(), actor, action, detail };
  if (tx) { tx.set(ref, row); return Promise.resolve(); }
  return ref.set(row).then(() => undefined);
}

export type MemberRow = {
  id: string; nickname: string; character_name: string; costume: string;
  photo_url: string | null; character_url: string | null; pin: string; token: string; sort: number;
  pin_fails: number; pin_locked_until: Date | null;
  invite_opened_at: Date | null; rsvp: "yes" | "no" | null; rsvp_at: Date | null;
  draw_opt: "in" | "out" | null; draw_opt_at: Date | null; result_viewed_at: Date | null;
};

function toMember(id: string, d: DocumentData): MemberRow {
  return { id, ...plain<Omit<MemberRow, "id">>(d) };
}

export async function getMember(fs: Firestore, id: string, tx?: Transaction): Promise<MemberRow | null> {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return null;
  const ref = fs.doc("members/" + id);
  const s = tx ? await tx.get(ref) : await ref.get();
  return s.exists ? toMember(s.id, s.data()!) : null;
}

export async function listMembers(fs: Firestore, tx?: Transaction): Promise<MemberRow[]> {
  const q = fs.collection("members");
  const snap = tx ? await tx.get(q) : await q.get();
  return snap.docs.map(d => toMember(d.id, d.data())).sort((a, b) => a.sort - b.sort || a.nickname.localeCompare(b.nickname, "th"));
}

export async function memberByToken(fs: Firestore, token: string): Promise<MemberRow | null> {
  const snap = await fs.collection("members").where("token", "==", token).limit(1).get();
  return snap.empty ? null : toMember(snap.docs[0].id, snap.docs[0].data());
}

export async function receiverOf(fs: Firestore, giverId: string, tx?: Transaction): Promise<string | null> {
  const ref = fs.doc("matches/" + giverId);
  const s = tx ? await tx.get(ref) : await ref.get();
  return (s.data()?.receiver_id as string | undefined) ?? null;
}

export async function allPairs(fs: Firestore, tx?: Transaction): Promise<{ giver: string; receiver: string }[]> {
  const q = fs.collection("matches");
  const snap = tx ? await tx.get(q) : await q.get();
  return snap.docs.map(d => ({ giver: d.id, receiver: d.data().receiver_id as string }));
}

export const now = () => FieldValue.serverTimestamp();

// What any visitor may see about a member: no PIN, token, statuses or results.
export function publicMember(m: Pick<MemberRow, "id" | "nickname" | "character_name" | "costume" | "photo_url" | "character_url">) {
  return { id: m.id, nickname: m.nickname, character: m.character_name, costume: m.costume, photo: m.photo_url, art: m.character_url };
}
