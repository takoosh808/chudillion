import { isPlayableDay } from "@/lib/content";
import { MAX_SCORE } from "@/lib/summary";
import { listOrders, standing, topScores } from "@/lib/wall";

// GET /api/wall?day=YYYY-MM-DD (add &top=1 for the leaderboard, &score=N for where N ranks). CDN-cached so a viral spike costs the database ~6 reads/minute
// per region, and stale copies keep the Wall up if Supabase has a bad moment.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const day = params.get("day");
  const top = params.has("top");
  if (!day || !isPlayableDay(day)) return Response.json({ error: "bad_day" }, { status: 400 });
  const score = params.has("score") ? Number(params.get("score")) : null;
  if (score !== null && !(Number.isInteger(score) && score >= 0 && score <= MAX_SCORE)) return Response.json({ error: "bad_score" }, { status: 400 });
  try {
    return Response.json(score !== null ? await standing(day, score) : top ? { scores: await topScores(day) } : await listOrders(day), {
      headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=300" },
    });
  } catch {
    return Response.json(
      { orders: [], count: 0, scores: [], degraded: true },
      { headers: { "Cache-Control": "public, s-maxage=5" } },
    );
  }
}
