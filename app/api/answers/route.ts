import { isPlayableDay, loadDay } from "@/lib/content";
import { treatFor } from "@/lib/menu";
import { readSession } from "@/lib/session";

// GET /api/answers?day=YYYY-MM-DD: the Answer Key, only once this player's Run is over.
export async function GET(request: Request) {
  const day = new URL(request.url).searchParams.get("day");
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!day || !isPlayableDay(day)) return json({ error: "bad_day" }, 400);
  const s = await readSession();
  if (!s || s.run.day !== day || (s.run.phase !== "order" && s.run.phase !== "done")) return json({ error: "not_finished" }, 403);
  const content = await loadDay(day);
  if (!content) return json({ error: "closed" }, 404);

  const yours = s.run.log.filter((e) => e.kind === "prompt").map((e) => (e.kind === "prompt" ? e.answer : null));
  return json({
    prompts: content.prompts.map((p, i) => ({
      text: p.text,
      yours: yours[i] ?? null,
      answers: p.answers
        .map((a) => {
          const golden = a.text === p.golden;
          const treat = treatFor(a.tier, golden);
          return { text: a.text, tier: treat.name, value: treat.cal, golden };
        })
        .sort((a, b) => b.value - a.value || a.text.localeCompare(b.text)),
    })),
  });
}
