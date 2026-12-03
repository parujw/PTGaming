import { audit, db } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { parseBudget } from "@/lib/budget";
import { requireAdmin } from "@/lib/admin";

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const row = parseBudget(await body(req));
  const fs = await db();
  const ref = await fs.collection("budget").add({ ...row, sort: Date.now() });
  await audit(fs, "admin", "budget_add", { id: ref.id, kind: row.kind, label: row.label, amount: row.amount });
  return json({ ok: true });
});
