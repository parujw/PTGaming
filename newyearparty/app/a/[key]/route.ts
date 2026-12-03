import { NextResponse } from "next/server";
import { adminKey, audit, db } from "@/lib/db";
import { keyMatches, setAdminCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Secret organizer link: /a/<admin_key> (the key lives in Firestore meta/secret).
// Opening it signs this browser in as an organizer for 30 days, no password needed.
export async function GET(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  const url = new URL("/admin", req.url);
  try {
    const fs = await db();
    if (!/^[A-Za-z0-9_-]{10,60}$/.test(key) || !keyMatches(key, adminKey())) {
      await new Promise(r => setTimeout(r, 800)); // slow down guessing
      url.searchParams.set("e", "link");
      return NextResponse.redirect(url);
    }
    await audit(fs, "admin", "login_link", {});
    const res = NextResponse.redirect(url);
    setAdminCookie(res);
    return res;
  } catch {
    url.searchParams.set("e", "server");
    return NextResponse.redirect(url);
  }
}
