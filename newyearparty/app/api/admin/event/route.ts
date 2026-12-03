import { audit, db, getEvent } from "@/lib/db";
import { body, HttpError, imageUrl, json, route, str } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";
import type { EventSettings } from "@/lib/seed";

const SCENES = ["meeting", "break", "opening", "dinner", "party"] as const;
const ACTS = ["costume", "lucky", "games", "gift"] as const;

// Validates and saves event details shown to members (date, venue, schedule, activities, rules…).
export const PUT = route(async (req: Request) => {
  await requireAdmin();
  const b = await body<Partial<EventSettings>>(req);
  const sql = await db();
  const cur = await getEvent(sql);
  const next: EventSettings = { ...cur };
  if (b.dateText !== undefined) next.dateText = str(b.dateText, 120);
  if (b.venue !== undefined) next.venue = str(b.venue, 200);
  if (b.announcement !== undefined) next.announcement = str(b.announcement, 600);
  if (b.closeAtText !== undefined) next.closeAtText = str(b.closeAtText, 120);
  if (b.minGift !== undefined) {
    const n = Number(b.minGift);
    if (!Number.isFinite(n) || n < 0 || n > 1e6) throw new HttpError(400, "ราคาของขวัญขั้นต่ำไม่ถูกต้อง");
    next.minGift = Math.round(n);
  }
  if (b.schedule !== undefined) {
    if (!Array.isArray(b.schedule) || b.schedule.length > 20) throw new HttpError(400, "กำหนดการไม่ถูกต้อง");
    next.schedule = b.schedule.map(s => ({
      time: str(s?.time, 40), title: str(s?.title, 120),
      scene: (SCENES as readonly string[]).includes(s?.scene) ? s.scene : "party",
    })).filter(s => s.time || s.title);
  }
  if (b.activities !== undefined) {
    if (!Array.isArray(b.activities) || b.activities.length > 8) throw new HttpError(400, "กิจกรรมไม่ถูกต้อง");
    next.activities = b.activities.map(a => ({
      key: (ACTS as readonly string[]).includes(a?.key) ? a.key : "gift",
      title: str(a?.title, 80), body: str(a?.body, 500),
      items: Array.isArray(a?.items) ? a.items.map(i => str(i, 80)).filter(Boolean).slice(0, 12) : undefined,
    }));
  }
  if (b.rules !== undefined) {
    if (!Array.isArray(b.rules) || b.rules.length > 15) throw new HttpError(400, "กติกาไม่ถูกต้อง");
    next.rules = b.rules.map(r => str(r, 160)).filter(Boolean);
  }
  if (b.giftExamples !== undefined) {
    if (!Array.isArray(b.giftExamples)) throw new HttpError(400, "ตัวอย่างของขวัญไม่ถูกต้อง");
    next.giftExamples = b.giftExamples.map(g => str(g, 60)).filter(Boolean).slice(0, 16);
  }
  if (b.images !== undefined) {
    if (typeof b.images !== "object" || !b.images) throw new HttpError(400, "ภาพประกอบไม่ถูกต้อง");
    const imgs: Record<string, string> = {};
    for (const [k, v] of Object.entries(b.images)) {
      if (!/^[a-z0-9_-]{1,30}$/.test(k)) continue;
      const u = imageUrl(v);
      if (u) imgs[k] = u;
    }
    next.images = imgs;
  }
  await sql`insert into settings (key, value, updated_at) values ('event', ${sql.json(next as never)}, now())
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
  await audit(sql, "admin", "event_edit", { fields: Object.keys(b) });
  return json({ ok: true, event: next });
});
