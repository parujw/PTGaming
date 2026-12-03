import type postgres from "postgres";
import { getDrawState, getEvent, publicMember, type MemberRow } from "./db";
import { HttpError } from "./http";
import { memberId } from "./auth";

export async function requireMember(sql: postgres.Sql): Promise<MemberRow> {
  const id = await memberId();
  if (!id) throw new HttpError(401, "กรุณาเลือกชื่อและใส่ PIN ก่อน");
  const [m] = await sql<MemberRow[]>`select * from members where id = ${id}`;
  if (!m) throw new HttpError(401, "ไม่พบชื่อนี้ในรายชื่อแล้ว เลือกชื่อใหม่อีกครั้ง");
  return m;
}

export async function counts(sql: postgres.Sql) {
  const [c] = await sql<{ total: number; opened: number; yes: number; no: number; drawIn: number; drawOut: number; noReply: number; viewed: number }[]>`
    select count(*)::int as total,
      count(invite_opened_at)::int as opened,
      count(*) filter (where rsvp = 'yes')::int as yes,
      count(*) filter (where rsvp = 'no')::int as no,
      count(*) filter (where draw_opt = 'in')::int as "drawIn",
      count(*) filter (where draw_opt = 'out')::int as "drawOut",
      count(*) filter (where rsvp is null)::int as "noReply",
      count(result_viewed_at)::int as viewed
    from members`;
  return c;
}

// Everything the signed-in member's own screens need. Never includes anyone else's result.
export async function mePayload(sql: postgres.Sql, m: MemberRow) {
  const [event, state, c, match] = await Promise.all([
    getEvent(sql),
    getDrawState(sql),
    counts(sql),
    sql<{ receiver_id: string }[]>`select receiver_id from matches where giver_id = ${m.id}`,
  ]);
  // Before the matching exists the member's own choice counts; after it, the locked list does.
  const inDraw = state.phase === "open" || state.phase === "closed" ? m.draw_opt === "in" : state.participants.includes(m.id);
  const canReveal = !!match[0] && (state.phase === "revealing" || (state.phase === "ended" && !!m.result_viewed_at));
  return {
    member: {
      ...publicMember(m),
      inviteOpened: !!m.invite_opened_at,
      rsvp: m.rsvp,
      rsvpAt: m.rsvp_at,
      drawOpt: m.draw_opt,
      drawOptAt: m.draw_opt_at,
      resultViewed: !!m.result_viewed_at,
    },
    event,
    phase: state.phase,
    inDraw,
    canReveal,
    counts: { total: c.total, yes: c.yes, drawIn: c.drawIn, replied: c.total - c.noReply },
  };
}
