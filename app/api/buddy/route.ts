import { currentPlayer } from "@/lib/auth";
import { cosmeticById } from "@/lib/cosmetics";
import { rejectUnsafe } from "@/lib/guard";
import { setBuddy } from "@/lib/players";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/buddy { hat?: id | null, shirt?: id | null }: change what the Buddy wears. Only owned items; null takes it off.
export async function POST(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const p = await currentPlayer();
  if (!p) return json({ error: "login" }, 401);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "bad_request" }, 400);

  const buddy = { ...p.buddy };
  for (const kind of ["hat", "shirt"] as const) {
    if (!(kind in body)) continue;
    const id = body[kind];
    if (id === null) delete buddy[kind];
    else if (typeof id === "string" && cosmeticById.get(id)?.kind === kind && buddy.owned?.includes(id)) buddy[kind] = id;
    else return json({ error: "not_owned" }, 400);
  }
  await setBuddy(p.id, buddy);
  return json({ buddy });
}
