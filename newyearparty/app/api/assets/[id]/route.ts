import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Images uploaded by organizers are stored in Postgres and served here.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("not found", { status: 404 });
  const sql = await db();
  const [a] = await sql<{ content_type: string; bytes: Buffer }[]>`select content_type, bytes from assets where id = ${id}`;
  if (!a) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(a.bytes), {
    headers: {
      "Content-Type": a.content_type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
