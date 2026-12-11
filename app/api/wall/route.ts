import { isPlayableDay } from "@/lib/content";
import { listOrders } from "@/lib/wall";

// GET /api/wall?day=YYYY-MM-DD. CDN-cached so a viral spike costs the database ~6 reads/minute
// per region, and stale copies keep the Wall up if Supabase has a bad moment.
export async function GET(request: Request) {
  const day = new URL(request.url).searchParams.get("day");
  if (!day || !isPlayableDay(day)) return Response.json({ error: "bad_day" }, { status: 400 });
  try {
    return Response.json(await listOrders(day), {
      headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=300" },
    });
  } catch {
    return Response.json(
      { orders: [], count: 0, degraded: true },
      { headers: { "Cache-Control": "public, s-maxage=5" } },
    );
  }
}
