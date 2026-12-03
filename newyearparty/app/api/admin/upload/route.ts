import { randomUUID } from "node:crypto";
import { audit, db, now } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 900 * 1024; // a Firestore document holds at most 1 MiB

// Organizer image upload (member photos, costume portraits, page illustrations).
// The browser shrinks images to ≤1000 px JPEG before sending; stored in Firestore, served at /api/assets/<id>.
export const POST = route(async (req: Request) => {
  await requireAdmin();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob)) throw new HttpError(400, "เลือกไฟล์ภาพก่อน");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "รองรับเฉพาะ JPG, PNG, WebP");
  if (file.size > MAX) throw new HttpError(413, "ไฟล์ใหญ่เกิน 900 KB ลองย่อภาพก่อน");
  const bytes = Buffer.from(await file.arrayBuffer());
  const fs = await db();
  const id = randomUUID();
  await fs.doc("assets/" + id).create({ content_type: file.type, bytes, created_at: now() });
  await audit(fs, "admin", "upload", { id, size: file.size });
  return json({ url: "/api/assets/" + id });
});
