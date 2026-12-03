import { db, getDrawState, getEvent, publicMember, type MemberRow } from "@/lib/db";
import { json, route } from "@/lib/http";

export const dynamic = "force-dynamic";

// Names and character art for the "who are you?" screen. No PINs, statuses or results.
export const GET = route(async () => {
  const sql = await db();
  const [members, event, state] = await Promise.all([
    sql<MemberRow[]>`select id, nickname, character_name, costume, photo_url, character_url from members order by sort, nickname`,
    getEvent(sql),
    getDrawState(sql),
  ]);
  return json({
    members: members.map(publicMember),
    event: { dateText: event.dateText, venue: event.venue, images: event.images },
    phase: state.phase,
  });
});
