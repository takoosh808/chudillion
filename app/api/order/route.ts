import { advance } from "@/lib/run";
import { priceOrder } from "@/lib/menu";
import { cleanNickname, NICKNAME_RULE } from "@/lib/nickname";
import { readSession, writeSession } from "@/lib/session";
import { postOrder } from "@/lib/wall";
import { summarize } from "@/lib/summary";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/order: spend the Bank and post the Order to today's Wall.
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "json_only" }, 415);
  const body = await request.json().catch(() => null);
  const s = await readSession();
  if (!s || !body || s.run.day !== body.day) return json({ error: "no_run" }, 409);
  if (s.run.phase !== "order") return json({ error: "not_allowed" }, 409);

  const nickname = cleanNickname(body.nickname);
  if (!nickname) return json({ error: "bad_nickname", message: `Nickname: ${NICKNAME_RULE}, nothing rude.` }, 400);
  // Never trust a client total: price it from the menu and check it against the signed Bank.
  const total = priceOrder(body.items);
  if (total === null) return json({ error: "bad_items" }, 400);
  if (total > s.run.bank) return json({ error: "over_budget" }, 400);

  try {
    // Run stats come from the signed log, so the Wall can't be fed made-up scores.
    await postOrder({ day: s.run.day, device_id: s.did, nickname, items: body.items, total, run: summarize(s.run.log, s.run.bank) });
  } catch {
    // The run is not advanced, so the player can retry; the order is safe to resubmit.
    return json({ error: "wall_busy" }, 503);
  }
  await writeSession({ ...s, step: s.step + 1, run: advance(s.run, { type: "ordered" }) });
  return json({ ok: true, nickname, items: body.items, total, change: s.run.bank - total });
}
