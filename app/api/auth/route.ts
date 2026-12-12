import { LOCK_MS, MAX_FAILS, PASSWORD_RULE, USERNAME_RULE, cleanUsername, hashPassword, validPassword, verifyPassword } from "@/lib/auth-core";
import { dropGuest, isTester, logIn, logOut, readGuest } from "@/lib/auth";
import { rejectUnsafe } from "@/lib/guard";
import { createPlayer, findByUsername, publicPlayer, setFails } from "@/lib/players";
import { readSession, writeSession } from "@/lib/session";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const me = (p: { username: string; cash: number; buddy: unknown }) => ({ username: p.username, cash: p.cash, buddy: p.buddy, tester: isTester(p.username) });

// POST /api/auth { action: "signup" | "login" | "logout", username, password }
export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch (e) {
    // Accounts need RUN_SECRET and Supabase (with the players table). Say so in the logs, and tell the player plainly.
    console.error("[auth] failed:", e instanceof Error ? e.message : e);
    const setup = e instanceof Error && /not set|not configured|at least 32/.test(e.message);
    return json({ error: setup ? "not_configured" : "unavailable", message: setup ? "Accounts aren't set up on this server yet." : "Accounts are unavailable right now. Try again soon." }, 503);
  }
}

async function handle(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "bad_request" }, 400);

  if (body.action === "logout") { await logOut(); return json({ ok: true }); }

  const username = cleanUsername(body.username);
  if (body.action === "signup") {
    if (!username) return json({ error: "bad_username", message: `Username: ${USERNAME_RULE}.` }, 400);
    if (!validPassword(body.password)) return json({ error: "bad_password", message: `Password: ${PASSWORD_RULE}.` }, 400);
    const guest = await readGuest();
    const made = await createPlayer(username, await hashPassword(body.password), guest);
    if (made === "taken") return json({ error: "taken", message: "That username is taken." }, 409);
    await logIn(made.id);
    // The guest is now this account: hand over today's run, and retire the cookie so it can't seed a second account.
    const s = await readSession();
    if (guest && s?.did === guest.id) await writeSession({ ...s, did: made.id });
    await dropGuest();
    return json(me(made));
  }

  if (body.action === "login") {
    const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";
    const found = username ? await findByUsername(username) : null;
    if (found && found.lockedUntil > Date.now()) return json({ error: "locked", message: "Too many wrong tries. Wait a few minutes." }, 429);
    const ok = await verifyPassword(password, found); // runs a hash even for unknown names
    if (!ok || !found) {
      if (found) { const fails = found.fails + 1; await setFails(found.id, fails, fails >= MAX_FAILS ? Date.now() + LOCK_MS : 0); }
      return json({ error: "wrong", message: "Wrong username or password." }, 401); // same answer either way
    }
    if (found.fails) await setFails(found.id, 0, 0);
    await logIn(found.id);
    return json(me(publicPlayer(found)));
  }
  return json({ error: "bad_request" }, 400);
}
