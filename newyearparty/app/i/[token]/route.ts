import { NextResponse } from "next/server";
import { db, memberByToken } from "@/lib/db";
import { setMemberCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Personal invitation link: /i/<token>. Signs the member in without a PIN, then opens the site.
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const url = new URL("/", req.url);
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(token)) return NextResponse.redirect(url);
  try {
    const fs = await db();
    const m = await memberByToken(fs, token);
    if (!m) {
      url.searchParams.set("e", "link");
      return NextResponse.redirect(url);
    }
    const res = NextResponse.redirect(url);
    setMemberCookie(res, m.id);
    return res;
  } catch {
    url.searchParams.set("e", "server");
    return NextResponse.redirect(url);
  }
}
