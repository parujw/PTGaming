import { audit, db } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";
import { parseBudget } from "@/lib/budget";

type Ctx = { params: Promise<{ id: string }> };

async function ref(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9]{1,40}$/.test(id)) throw new HttpError(404, "ไม่พบรายการ");
  const fs = await db();
  return { fs, id, ref: fs.doc("budget/" + id) };
}

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const row = parseBudget(await body(req));
  const { fs, id, ref: r } = await ref(ctx);
  if (!(await r.get()).exists) throw new HttpError(404, "ไม่พบรายการ");
  await r.update(row);
  await audit(fs, "admin", "budget_edit", { id, label: row.label, amount: row.amount });
  return json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { fs, id, ref: r } = await ref(ctx);
  const s = await r.get();
  if (!s.exists) throw new HttpError(404, "ไม่พบรายการ");
  await r.delete();
  await audit(fs, "admin", "budget_delete", { id, label: s.get("label") });
  return json({ ok: true });
});
