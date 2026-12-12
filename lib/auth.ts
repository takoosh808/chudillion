import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NEW_BUDDY, getPlayer, type Player } from "./players";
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

// Guests (nobody signed in) live entirely in a signed cookie: progress stays in this browser and needs no database.
// An older copy of the cookie can be restored by hand; accepted, like the run cookie (lib/session.ts).
const GUEST = process.env.NODE_ENV === "production" ? "__Host-fl_guest" : "fl_guest";
const GUEST_MAX_AGE_S = 60 * 60 * 24 * 400; // the longest browsers allow

export async function readGuest(): Promise<Player | null> {
  const g = unseal((await cookies()).get(GUEST)?.value) as (Omit<Player, "username"> & { g?: 1 }) | null;
  return g?.g === 1 ? { id: g.id, username: `Guest #${String(parseInt(g.id.slice(0, 4), 16) % 10_000).padStart(4, "0")}`, cash: g.cash, buddy: g.buddy, lastDay: g.lastDay } : null;
}

export async function saveGuest({ id, cash, buddy, lastDay }: Omit<Player, "username">) {
  (await cookies()).set(GUEST, seal({ g: 1, id, cash, buddy, lastDay }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: GUEST_MAX_AGE_S,
  });
  return true;
}

export async function dropGuest() {
  (await cookies()).delete(GUEST);
}

export type SignedIn = Player & { tester: boolean; savedCash: number; guest: boolean };

async function account(): Promise<Player | null> {
  const t = unseal((await cookies()).get(COOKIE)?.value) as { id?: string; exp?: number } | null;
  return t?.id && t.exp && t.exp >= Date.now() ? getPlayer(t.id) : null;
}

// Whoever is playing: the signed-in account (read fresh from storage, so the wallet is never stale), else this browser's guest.
export async function currentPlayer(): Promise<SignedIn> {
  const p = await account();
  if (p) {
    const tester = isTester(p.username);
    return { ...p, cash: tester ? TEST_CASH : p.cash, savedCash: p.cash, tester, guest: false };
  }
  let g = await readGuest();
  if (!g) {
    await saveGuest({ id: randomUUID(), cash: 0, buddy: NEW_BUDDY, lastDay: null });
    g = (await readGuest())!;
  }
  return { ...g, savedCash: g.cash, tester: false, guest: true };
}
