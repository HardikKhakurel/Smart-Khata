import { getUser } from "@/lib/auth";
import { get } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/attachments/[name]">) {
  const { name } = await ctx.params;
  if (!/^\d+-[a-f0-9]{20}\.(png|jpg|webp|gif|heic|pdf)$/.test(name)) return new Response("Not found", { status: 404 });
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const row = await get<{ mime: string; data: Uint8Array }>(
    `SELECT a.mime, a.data FROM attachments a JOIN businesses b ON b.id = a.business_id WHERE a.id = ? AND b.owner_id = ?`,
    name,
    user.id,
  );
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.mime, "Cache-Control": "private, max-age=3600" } });
}
