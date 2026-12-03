import { audit, db } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 2.5 * 1024 * 1024;

// Organizer image upload (member photos, costume portraits, page illustrations).
// The browser shrinks images before sending; stored in Postgres, served at /api/assets/<id>.
export const POST = route(async (req: Request) => {
  await requireAdmin();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob)) throw new HttpError(400, "เลือกไฟล์ภาพก่อน");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "รองรับเฉพาะ JPG, PNG, WebP");
  if (file.size > MAX) throw new HttpError(413, "ไฟล์ใหญ่เกิน 2.5 MB");
  const bytes = Buffer.from(await file.arrayBuffer());
  const sql = await db();
  const [row] = await sql<{ id: string }[]>`insert into assets (content_type, bytes) values (${file.type}, ${bytes}) returning id`;
  await audit(sql, "admin", "upload", { id: row.id, size: file.size });
  return json({ url: "/api/assets/" + row.id });
});
