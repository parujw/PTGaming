import { isAdmin } from "./auth";
import { HttpError } from "./http";

export async function requireAdmin() {
  if (!(await isAdmin())) throw new HttpError(401, "กรุณาเข้าสู่ระบบทีมจัดงาน");
}
