import "server-only";
import { cookies } from "next/headers";
import { getPlayer, type Player } from "./players";
import { seal, unseal } from "./session";

// The login cookie: just the player's id and an expiry, signed like the run cookie.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-fl_user" : "fl_user";
const MAX_AGE_S = 60 * 60 * 24 * 30;

export async function logIn(id: string) {
  (await cookies()).set(COOKIE, seal({ id, exp: Date.now() + MAX_AGE_S * 1000 }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE_S,
  });
}

export async function logOut() {
  (await cookies()).delete(COOKIE);
}

// TESTING ONLY: usernames in TEST_CASH_USERS (comma-separated, set in the environment) are testers: they see a huge wallet and
// get the dev weight control, so every rank can be tried.
// The pretend cash is never saved: `savedCash` is what's really in the account. Unset the variable to switch this off.
const TEST_CASH = 99_999;
export const isTester = (username: string) => testers().includes(username.toLowerCase());
const testers = () => (process.env.TEST_CASH_USERS ?? "").toLowerCase().split(",").map((n) => n.trim()).filter(Boolean);

export type SignedIn = Player & { tester: boolean; savedCash: number };

// The signed-in player, read fresh from storage (so the wallet is never stale), or null.
export async function currentPlayer(): Promise<SignedIn | null> {
  const t = unseal((await cookies()).get(COOKIE)?.value) as { id?: string; exp?: number } | null;
  if (!t?.id || !t.exp || t.exp < Date.now()) return null;
  const p = await getPlayer(t.id);
  if (!p) return null;
  const tester = isTester(p.username);
  return { ...p, cash: tester ? TEST_CASH : p.cash, savedCash: p.cash, tester };
}
