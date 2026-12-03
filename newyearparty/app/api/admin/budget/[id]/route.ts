import { audit, db } from "@/lib/db";
import { body, HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";
import { parseBudget } from "@/lib/budget";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const id = Number((await ctx.params).id);
  const row = parseBudget(await body(req));
  const sql = await db();
  const r = await sql`update budget set ${sql(row)} where id = ${id} returning id`;
  if (!r.length) throw new HttpError(404, "ไม่พบรายการ");
  await audit(sql, "admin", "budget_edit", { id, label: row.label, amount: row.amount });
  return json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const id = Number((await ctx.params).id);
  const sql = await db();
  const r = await sql<{ label: string }[]>`delete from budget where id = ${id} returning label`;
  if (!r.length) throw new HttpError(404, "ไม่พบรายการ");
  await audit(sql, "admin", "budget_delete", { id, label: r[0].label });
  return json({ ok: true });
});
