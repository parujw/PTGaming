import { db } from "@/lib/db";
import { json, route } from "@/lib/http";
import { mePayload, requireMember } from "@/lib/me";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const sql = await db();
  const m = await requireMember(sql);
  return json(await mePayload(sql, m));
});
