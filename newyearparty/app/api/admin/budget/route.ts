import { audit, db } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { parseBudget } from "@/lib/budget";
import { requireAdmin } from "@/lib/admin";

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const row = parseBudget(await body(req));
  const sql = await db();
  const [r] = await sql<{ id: number }[]>`insert into budget ${sql(row)} returning id`;
  await audit(sql, "admin", "budget_add", { id: r.id, kind: row.kind, label: row.label, amount: row.amount });
  return json({ ok: true });
});
