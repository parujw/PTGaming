import { db, getDrawState, getEvent, listMembers, publicMember } from "@/lib/db";
import { json, route } from "@/lib/http";

export const dynamic = "force-dynamic";

// Names and character art for the "who are you?" screen. No PINs, statuses or results.
export const GET = route(async () => {
  const fs = await db();
  const [members, event, state] = await Promise.all([listMembers(fs), getEvent(fs), getDrawState(fs)]);
  return json({
    members: members.map(publicMember),
    event: { dateText: event.dateText, venue: event.venue, images: event.images },
    phase: state.phase,
  });
});
