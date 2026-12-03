import { db, getDrawState, getEvent, type MemberRow } from "@/lib/db";
import { checkMatching } from "@/lib/derange";
import { json, route } from "@/lib/http";
import { counts } from "@/lib/me";
import { requireAdmin } from "@/lib/admin";
import { LIBRARY } from "@/lib/seed";

export const dynamic = "force-dynamic";

// Everything the dashboard shows. Who-got-whom is NOT included: only a validity check.
export const GET = route(async () => {
  await requireAdmin();
  const sql = await db();
  const [members, event, state, c, pairs, auditRows, budget, assets] = await Promise.all([
    sql<(MemberRow & { matched: boolean })[]>`
      select m.*, exists(select 1 from matches x where x.giver_id = m.id) as matched
      from members m order by sort, nickname`,
    getEvent(sql),
    getDrawState(sql),
    counts(sql),
    sql<{ giver: string; receiver: string }[]>`select giver_id as giver, receiver_id as receiver from matches`,
    sql`select id, at, actor, action, detail from audit_log order by id desc limit 80`,
    sql`select id, kind, label, amount::float as amount, category, note, spent_on, sort from budget order by kind, sort, id`,
    sql`select id, content_type, created_at from assets order by created_at desc limit 100`,
  ]);
  const check = pairs.length ? checkMatching(state.participants, pairs) : null;
  return json({
    members: members.map(m => ({
      id: m.id, nickname: m.nickname, character: m.character_name, costume: m.costume,
      photo: m.photo_url, art: m.character_url, pin: m.pin, token: m.token, sort: m.sort,
      locked: !!m.pin_locked_until && m.pin_locked_until > new Date(),
      inviteOpenedAt: m.invite_opened_at, rsvp: m.rsvp, rsvpAt: m.rsvp_at,
      drawOpt: m.draw_opt, drawOptAt: m.draw_opt_at, resultViewedAt: m.result_viewed_at,
      matched: m.matched, participant: state.participants.includes(m.id),
    })),
    counts: c,
    phase: state.phase,
    participants: state.participants.length,
    generatedAt: state.generated_at,
    check,
    event,
    library: LIBRARY,
    uploads: assets.map(a => ({ url: "/api/assets/" + a.id, type: a.content_type, at: a.created_at })),
    audit: auditRows,
    budget,
  });
});
