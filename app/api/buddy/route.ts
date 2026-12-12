import { currentPlayer, saveGuest } from "@/lib/auth";
import { GENDERS, SKINS } from "@/lib/buddy-art";
import { cosmeticById } from "@/lib/cosmetics";
import { rejectUnsafe } from "@/lib/guard";
import { setBuddy } from "@/lib/players";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/buddy { hat?, shirt?, gender?, skin?, weight? }: change what the Buddy wears (owned items only; null takes it off)
// or how it looks (free).
// `weight` is the dev control and only works for testers (TEST_CASH_USERS).
export async function POST(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const p = await currentPlayer();
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "bad_request" }, 400);

  const buddy = { ...p.buddy };
  if ("weight" in body) {
    if (!p.tester) return json({ error: "forbidden" }, 403);
    if (!Number.isInteger(body.weight) || body.weight < 1 || body.weight > 99_999) return json({ error: "bad_weight" }, 400);
    buddy.weight = body.weight;
  }
  if ("gender" in body) {
    if (!GENDERS.includes(body.gender)) return json({ error: "bad_look" }, 400);
    buddy.gender = body.gender;
  }
  if ("skin" in body) {
    if (typeof body.skin !== "string" || !Object.hasOwn(SKINS, body.skin)) return json({ error: "bad_look" }, 400);
    buddy.skin = body.skin;
  }
  for (const kind of ["hat", "shirt"] as const) {
    if (!(kind in body)) continue;
    const id = body[kind];
    if (id === null) delete buddy[kind];
    else if (typeof id === "string" && cosmeticById.get(id)?.kind === kind && buddy.owned?.includes(id)) buddy[kind] = id;
    else return json({ error: "not_owned" }, 400);
  }
  await (p.guest ? saveGuest({ ...p, buddy }) : setBuddy(p.id, buddy));
  return json({ buddy });
}
