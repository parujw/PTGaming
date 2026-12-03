import { audit, db, getMember, randomPin, randomToken } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

// New PIN and/or new invitation link. The old link stops working.
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const b = await body<{ what?: "pin" | "token" }>(req);
  const fs = await db();
  if (!(await getMember(fs, id))) throw new HttpError(404, "ไม่พบสมาชิก");
  await fs.doc("members/" + id).update(
    b.what === "token" ? { token: randomToken() } : { pin: randomPin(), pin_fails: 0, pin_locked_until: null },
  );
  await audit(fs, "admin", b.what === "token" ? "token_reset" : "pin_reset", { id });
  return json({ ok: true });
});
