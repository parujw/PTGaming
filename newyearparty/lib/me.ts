import { getDrawState, getEvent, getMember, listMembers, publicMember, receiverOf, type DB, type MemberRow } from "./db";
import { HttpError } from "./http";
import { memberId } from "./auth";

export async function requireMember(fs: DB): Promise<MemberRow> {
  const id = await memberId();
  if (!id) throw new HttpError(401, "กรุณาเลือกชื่อและใส่ PIN ก่อน");
  const m = await getMember(fs, id);
  if (!m) throw new HttpError(401, "ไม่พบชื่อนี้ในรายชื่อแล้ว เลือกชื่อใหม่อีกครั้ง");
  return m;
}

export function tally(members: MemberRow[]) {
  const n = (f: (m: MemberRow) => boolean) => members.filter(f).length;
  return {
    total: members.length,
    opened: n(m => !!m.invite_opened_at),
    yes: n(m => m.rsvp === "yes"),
    no: n(m => m.rsvp === "no"),
    drawIn: n(m => m.draw_opt === "in"),
    drawOut: n(m => m.draw_opt === "out"),
    noReply: n(m => !m.rsvp),
    viewed: n(m => !!m.result_viewed_at),
  };
}

export async function counts(fs: DB) {
  return tally(await listMembers(fs));
}

// Everything the signed-in member's own screens need. Never includes anyone else's result.
export async function mePayload(fs: DB, m: MemberRow) {
  const [event, state, c, receiver] = await Promise.all([getEvent(fs), getDrawState(fs), counts(fs), receiverOf(fs, m.id)]);
  // Before the matching exists the member's own choice counts; after it, the locked list does.
  const inDraw = state.phase === "open" || state.phase === "closed" ? m.draw_opt === "in" : state.participants.includes(m.id);
  const canReveal = !!receiver && (state.phase === "revealing" || (state.phase === "ended" && !!m.result_viewed_at));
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
