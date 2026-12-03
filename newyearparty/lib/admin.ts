import { isAdmin } from "./auth";
import { db } from "./db";
import { HttpError } from "./http";

export async function requireAdmin() {
  await db(); // loads the cookie-signing key before checking the admin cookie
  if (!(await isAdmin())) throw new HttpError(401, "กรุณาเข้าสู่ระบบทีมจัดงาน");
}
