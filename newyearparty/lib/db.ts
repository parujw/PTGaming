import postgres from "postgres";
import { DEFAULT_EVENT, SEED_BUDGET, SEED_MEMBERS, type EventSettings } from "./seed";

declare global {
  // eslint-disable-next-line no-var
  var __pdb: postgres.Sql | undefined;
  // eslint-disable-next-line no-var
  var __pdbReady: Promise<void> | undefined;
}

export class ConfigError extends Error {}

function client(): postgres.Sql {
  if (!process.env.DATABASE_URL) throw new ConfigError("DATABASE_URL is not set");
  if (!globalThis.__pdb) {
    const url = process.env.DATABASE_URL;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes("host=/");
    globalThis.__pdb = postgres(url, {
      prepare: false, // required for Supabase's transaction pooler
      max: 5,
      idle_timeout: 20,
      ssl: local ? false : "require",
      onnotice: () => {},
    });
  }
  return globalThis.__pdb;
}

const SCHEMA = /* sql */ `
create table if not exists members (
  id text primary key,
  nickname text not null unique,
  character_name text not null,
  costume text not null default '',
  photo_url text,
  character_url text,
  pin text not null,
  token text not null unique,
  sort int not null default 0,
  pin_fails int not null default 0,
  pin_locked_until timestamptz,
  invite_opened_at timestamptz,
  rsvp text check (rsvp in ('yes','no')),
  rsvp_at timestamptz,
  draw_opt text check (draw_opt in ('in','out')),
  draw_opt_at timestamptz,
  result_viewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists draw_state (
  id int primary key check (id = 1),
  phase text not null default 'open' check (phase in ('open','closed','matched','revealing','ended')),
  participants text[] not null default '{}',
  generated_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists matches (
  giver_id text primary key references members(id) on delete restrict,
  receiver_id text not null unique references members(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint no_self_match check (giver_id <> receiver_id)
);

create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  content_type text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail jsonb not null default '{}'::jsonb
);

create table if not exists budget (
  id bigserial primary key,
  kind text not null check (kind in ('income','plan','expense')),
  label text not null,
  amount numeric(12,2) not null check (amount >= 0),
  category text,
  note text,
  spent_on date,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
`;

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

async function migrateAndSeed(sql: postgres.Sql) {
  await sql.unsafe("select pg_advisory_lock(727027)");
  try {
    await sql.unsafe(SCHEMA);
    await sql`insert into draw_state (id) values (1) on conflict (id) do nothing`;
    await sql`insert into settings (key, value) values ('event', ${sql.json(DEFAULT_EVENT as never)}) on conflict (key) do nothing`;
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from members`;
    if (n === 0) {
      let i = 0;
      for (const m of SEED_MEMBERS) {
        i++;
        await sql`insert into members (id, nickname, character_name, pin, token, sort)
          values (${"m" + String(i).padStart(2, "0")}, ${m.nickname}, ${m.character}, ${randomPin()}, ${randomToken()}, ${i})`;
      }
    }
    const [{ b }] = await sql<{ b: number }[]>`select count(*)::int as b from budget`;
    if (b === 0) {
      let s = 0;
      for (const row of SEED_BUDGET) await sql`insert into budget (kind, label, amount, sort) values (${row.kind}, ${row.label}, ${row.amount}, ${s++})`;
    }
  } finally {
    await sql.unsafe("select pg_advisory_unlock(727027)");
  }
}

export async function db(): Promise<postgres.Sql> {
  const sql = client();
  if (!globalThis.__pdbReady) {
    globalThis.__pdbReady = migrateAndSeed(sql).catch(e => {
      globalThis.__pdbReady = undefined;
      throw e;
    });
  }
  await globalThis.__pdbReady;
  return sql;
}

export async function getEvent(sql: postgres.Sql): Promise<EventSettings> {
  const rows = await sql<{ value: EventSettings }[]>`select value from settings where key = 'event'`;
  return { ...DEFAULT_EVENT, ...(rows[0]?.value ?? {}) };
}

export type Phase = "open" | "closed" | "matched" | "revealing" | "ended";
export async function getDrawState(sql: postgres.Sql | postgres.TransactionSql) {
  const [row] = await sql<{ phase: Phase; participants: string[]; generated_at: Date | null }[]>`
    select phase, participants, generated_at from draw_state where id = 1`;
  return row;
}

export async function audit(sql: postgres.Sql | postgres.TransactionSql, actor: string, action: string, detail: Record<string, unknown> = {}) {
  await sql`insert into audit_log (actor, action, detail) values (${actor}, ${action}, ${sql.json(detail as never)})`;
}

export type MemberRow = {
  id: string; nickname: string; character_name: string; costume: string;
  photo_url: string | null; character_url: string | null; pin: string; token: string; sort: number;
  pin_fails: number; pin_locked_until: Date | null;
  invite_opened_at: Date | null; rsvp: "yes" | "no" | null; rsvp_at: Date | null;
  draw_opt: "in" | "out" | null; draw_opt_at: Date | null; result_viewed_at: Date | null;
};

// What any visitor may see about a member: no PIN, token, statuses or results.
export function publicMember(m: Pick<MemberRow, "id" | "nickname" | "character_name" | "costume" | "photo_url" | "character_url">) {
  return { id: m.id, nickname: m.nickname, character: m.character_name, costume: m.costume, photo: m.photo_url, art: m.character_url };
}
