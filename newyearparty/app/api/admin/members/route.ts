import { audit, db, randomPin, randomToken } from "@/lib/db";
import { body, HttpError, imageUrl, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const b = await body(req);
  const nickname = str(b.nickname, 40);
  if (!nickname) throw new HttpError(400, "ใส่ชื่อเล่นก่อน");
  const character = str(b.character, 60) || "พ." + nickname;
  const sql = await db();
  const [{ next }] = await sql<{ next: number }[]>`
    select coalesce(max(substring(id from 2)::int), 0) + 1 as next from members where id ~ '^m[0-9]+$'`;
  const id = "m" + String(next).padStart(2, "0");
  const [{ sort }] = await sql<{ sort: number }[]>`select coalesce(max(sort), 0) + 1 as sort from members`;
  await sql`insert into members (id, nickname, character_name, costume, photo_url, character_url, pin, token, sort)
    values (${id}, ${nickname}, ${character}, ${str(b.costume, 80)}, ${imageUrl(b.photo ?? null)}, ${imageUrl(b.art ?? null)},
      ${randomPin()}, ${randomToken()}, ${sort})`;
  await audit(sql, "admin", "member_add", { id, nickname });
  return json({ ok: true, id });
});
