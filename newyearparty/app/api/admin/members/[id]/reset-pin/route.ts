import { audit, db, randomPin, randomToken } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

// New PIN and/or new invitation link. The old link stops working.
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const b = await body<{ what?: "pin" | "token" }>(req);
  const sql = await db();
  const rows = b.what === "token"
    ? await sql`update members set token = ${randomToken()} where id = ${id} returning id`
    : await sql`update members set pin = ${randomPin()}, pin_fails = 0, pin_locked_until = null where id = ${id} returning id`;
  if (!rows.length) throw new HttpError(404, "ไม่พบสมาชิก");
  await audit(sql, "admin", b.what === "token" ? "token_reset" : "pin_reset", { id });
  return json({ ok: true });
});
