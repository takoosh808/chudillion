import { currentPlayer, saveGuest } from "@/lib/auth";
import { addCosmetics } from "@/lib/buddy";
import { cosmeticById, priceCosmetics } from "@/lib/cosmetics";
import { rejectUnsafe } from "@/lib/guard";
import { spendCash } from "@/lib/players";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/shop { cosmetics: [id, ...] }: buy Buddy cosmetics from the saved wallet, any time.
// (Food is bought at the end of a Run, because that is when the Buddy is fed.)
export async function POST(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const player = await currentPlayer();
  const body = await request.json().catch(() => null);
  const ids: string[] = body?.cosmetics;
  const total = priceCosmetics(ids);
  if (total === null || ids.length === 0) return json({ error: "bad_items" }, 400);
  if (ids.some((id) => player.buddy.owned?.includes(id))) return json({ error: "already_owned" }, 400);
  if (total > player.cash) return json({ error: "over_budget" }, 400);

  const buddy = addCosmetics(player.buddy, ids.map((id) => ({ id, kind: cosmeticById.get(id)!.kind })));
  // Testers spend pretend cash, so their real wallet stays as it was (see lib/auth.ts).
  const cash = player.tester ? player.savedCash : player.cash - total;
  const spent = player.guest ? await saveGuest({ ...player, cash, buddy }) : await spendCash(player.id, player.savedCash, cash, buddy);
  if (!spent) return json({ error: "busy", message: "Your wallet changed. Try again." }, 409);
  return json({ cash: player.tester ? player.cash - total : cash, buddy });
}
