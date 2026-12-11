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

// The signed-in player, read fresh from storage (so the wallet is never stale), or null.
export async function currentPlayer(): Promise<Player | null> {
  const t = unseal((await cookies()).get(COOKIE)?.value) as { id?: string; exp?: number } | null;
  if (!t?.id || !t.exp || t.exp < Date.now()) return null;
  return getPlayer(t.id);
}
