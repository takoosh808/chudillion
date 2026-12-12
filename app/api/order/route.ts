import { advance } from "@/lib/run";
import { byId, priceOrder } from "@/lib/menu";
import { cosmeticById, priceCosmetics } from "@/lib/cosmetics";
import { addCosmetics, feed } from "@/lib/buddy";
import { currentPlayer, saveGuest } from "@/lib/auth";
import { rejectUnsafe } from "@/lib/guard";
import { getPlayer, settleDay } from "@/lib/players";
import { readSession, writeSession } from "@/lib/session";
import { postOrder } from "@/lib/wall";
import { summarize } from "@/lib/summary";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/order: spend cash (today's Trivia winnings plus the saved wallet), post an account's Order to the Wall,
// feed the Buddy, and settle the Day, all once.
export async function POST(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const player = await currentPlayer();
  const body = await request.json().catch(() => null);
  const s = await readSession();
  if (!s || s.did !== player.id || !body || s.run.day !== body.day) return json({ error: "no_run" }, 409);
  if (s.run.phase !== "order") return json({ error: "not_allowed" }, 409);
  if (player.lastDay && player.lastDay >= s.run.day) return json({ error: "played" }, 409);

  const nickname = player.username; // the Wall shows the account's username (already length- and language-checked at signup)
  // Never trust a client total: price it from the menu and check it against the wallet plus today's signed winnings.
  const food = priceOrder(body.items);
  const dressed: string[] = body.cosmetics ?? [];
  const cosmetics = priceCosmetics(dressed);
  if (food === null || cosmetics === null) return json({ error: "bad_items" }, 400);
  if (dressed.some((id) => player.buddy.owned?.includes(id))) return json({ error: "already_owned" }, 400);
  const budget = player.cash + s.run.bank;
  if (food + cosmetics > budget) return json({ error: "over_budget" }, 400);

  // The Wall shows the treats this run earned (from the signed log) plus anything bought. Cosmetics stay private.
  const treats = s.run.log.flatMap((e) => (e.kind === "prompt" && e.treat ? [e.treat] : []));
  const items: string[] = [...treats, ...body.items];
  const calories = items.map((id) => byId.get(id)?.cal ?? 0);
  const buddy = addCosmetics(feed(player.buddy, s.run.day, calories), dressed.map((id) => ({ id, kind: cosmeticById.get(id)!.kind })));
  // Testers spend pretend cash, so their real wallet is left exactly as it was (see lib/auth.ts).
  const cash = player.tester ? player.savedCash : budget - food - cosmetics;

  try {
    // Run stats come from the signed log, so the Wall can't be fed made-up scores. Safe to retry: one Order per player per Day.
    // Guests stay off the Wall: a private window can replay a Day, and only accounts are held to one.
    if (!player.guest) await postOrder({ day: s.run.day, device_id: player.id, nickname, items, total: player.tester ? Math.min(food, 70) : food, run: summarize(s.run.log, s.run.bank) });
    const settled = player.guest
      ? await saveGuest({ id: player.id, cash, buddy, lastDay: s.run.day })
      : await settleDay(player.id, s.run.day, cash, buddy, player.savedCash);
    if (!settled) {
      const now = await getPlayer(player.id); // lost a race: either the Day is already paid, or the wallet moved under us
      return now?.lastDay && now.lastDay >= s.run.day ? json({ error: "played" }, 409) : json({ error: "busy", message: "Your wallet changed. Try placing the order again." }, 409);
    }
  } catch {
    return json({ error: "wall_busy" }, 503); // nothing was charged yet, so the order is safe to resubmit
  }
  await writeSession({ ...s, step: s.step + 1, run: advance(s.run, { type: "ordered" }) });
  return json({ ok: true, nickname, items, total: food, cosmetics: dressed, cash: player.tester ? budget - food - cosmetics : cash, weightBefore: player.buddy.weight, buddy });
}
