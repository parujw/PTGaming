import { HttpError, str } from "./http";

export function parseBudget(b: Record<string, unknown>) {
  const kind = str(b.kind, 10);
  if (!["income", "plan", "expense"].includes(kind)) throw new HttpError(400, "ประเภทรายการไม่ถูกต้อง");
  const label = str(b.label, 120);
  if (!label) throw new HttpError(400, "ใส่ชื่อรายการก่อน");
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1e8) throw new HttpError(400, "จำนวนเงินไม่ถูกต้อง");
  const spent = str(b.spentOn, 10);
  return {
    kind, label, amount,
    category: str(b.category, 120) || null,
    note: str(b.note, 300) || null,
    spent_on: /^\d{4}-\d{2}-\d{2}$/.test(spent) ? spent : null,
  };
}

