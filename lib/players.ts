import "server-only";
import { randomUUID } from "node:crypto";
import type { Buddy } from "./buddy";

// Accounts. Like the Wall, this talks to Supabase's REST API over fetch (no SDK), with an in-memory
// fallback outside production so local dev needs no setup. Only the server ever sees these rows.

export type Player = { id: string; username: string; cash: number; buddy: Buddy; lastDay: string | null };
export type Credentials = Player & { salt: string; hash: string; fails: number; lockedUntil: number };

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const NEW_BUDDY: Buddy = { weight: 80, fed: [] };

// shortcut: dev-only in-memory accounts, lost on restart. Production refuses to run without Supabase.
const memory = new Map<string, Credentials>();
const configured = () => {
  if (URL_ && KEY) return true;
  if (process.env.NODE_ENV === "production") throw new Error("Supabase is not configured");
  return false;
};
const headers = (extra: Record<string, string> = {}) => ({ apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...extra });
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/rest/v1/players${path}`, { ...init, signal: AbortSignal.timeout(5_000), headers: headers(init.headers as Record<string, string>) });

type Row = { id: string; username: string; salt: string; hash: string; cash: number; buddy: Buddy; last_day: string | null; fails: number; locked_until: string | null };
const fromRow = (r: Row): Credentials => ({
  id: r.id, username: r.username, salt: r.salt, hash: r.hash, cash: r.cash, buddy: r.buddy, lastDay: r.last_day,
  fails: r.fails, lockedUntil: r.locked_until ? Date.parse(r.locked_until) : 0,
});
export const publicPlayer = ({ id, username, cash, buddy, lastDay }: Credentials): Player => ({ id, username, cash, buddy, lastDay });

// `start` is the progress made as a guest, carried into the new account.
export async function createPlayer(username: string, pw: { salt: string; hash: string }, start?: Player | null): Promise<Player | "taken"> {
  const key = username.toLowerCase();
  const { cash, buddy, lastDay } = start ?? { cash: 0, buddy: NEW_BUDDY, lastDay: null };
  if (!configured()) {
    if ([...memory.values()].some((p) => p.username.toLowerCase() === key)) return "taken";
    const p: Credentials = { id: randomUUID(), username, ...pw, cash, buddy, lastDay, fails: 0, lockedUntil: 0 };
    memory.set(p.id, p);
    return publicPlayer(p);
  }
  const res = await rest("", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ username, username_key: key, ...pw, cash, buddy, last_day: lastDay }) });
  if (res.status === 409) return "taken"; // unique violation on username_key
  if (!res.ok) throw new Error(`createPlayer ${res.status}`);
  return publicPlayer(fromRow((await res.json())[0]));
}

export async function findByUsername(username: string): Promise<Credentials | null> {
  const key = username.toLowerCase();
  if (!configured()) return [...memory.values()].find((p) => p.username.toLowerCase() === key) ?? null;
  const res = await rest(`?username_key=eq.${encodeURIComponent(key)}&select=*`, { cache: "no-store" });
  if (!res.ok) throw new Error(`findByUsername ${res.status}`);
  const rows: Row[] = await res.json();
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function getPlayer(id: string): Promise<Player | null> {
  if (!configured()) { const p = memory.get(id); return p ? publicPlayer(p) : null; }
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const res = await rest(`?id=eq.${id}&select=*`, { cache: "no-store" });
  if (!res.ok) throw new Error(`getPlayer ${res.status}`);
  const rows: Row[] = await res.json();
  return rows[0] ? publicPlayer(fromRow(rows[0])) : null;
}

// Lockout bookkeeping. shortcut: read-modify-write, so two simultaneous bad logins may count as one; fine for a lockout.
export async function setFails(id: string, fails: number, lockedUntil: number): Promise<void> {
  if (!configured()) { const p = memory.get(id); if (p) Object.assign(p, { fails, lockedUntil }); return; }
  const res = await rest(`?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ fails, locked_until: lockedUntil ? new Date(lockedUntil).toISOString() : null }) });
  if (!res.ok) throw new Error(`setFails ${res.status}`);
}

export async function setBuddy(id: string, buddy: Buddy): Promise<void> {
  if (!configured()) { const p = memory.get(id); if (p) p.buddy = buddy; return; }
  const res = await rest(`?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ buddy }) });
  if (!res.ok) throw new Error(`setBuddy ${res.status}`);
}

// Finishing a Day: new wallet and Buddy, and the Day marked as paid. Only succeeds if this Day hasn't been settled yet and the
// wallet still holds `expectedCash`, so a replayed or racing request can't pay out twice. Returns false if it lost that race.
export async function settleDay(id: string, day: string, cash: number, buddy: Buddy, expectedCash: number): Promise<boolean> {
  if (!configured()) {
    const p = memory.get(id);
    if (!p || p.cash !== expectedCash || (p.lastDay && p.lastDay >= day)) return false;
    Object.assign(p, { cash, buddy, lastDay: day });
    return true;
  }
  // `cash=eq.` makes this fail if a shop purchase changed the wallet since it was read, so money can't be duplicated.
  const res = await rest(`?id=eq.${id}&cash=eq.${expectedCash}&or=(last_day.is.null,last_day.lt.${day})`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ cash, buddy, last_day: day }),
  });
  if (!res.ok) throw new Error(`settleDay ${res.status}`);
  return (await res.json()).length === 1;
}

// A purchase outside a Run: swap the wallet and Buddy, but only if the wallet still holds `expectedCash` (so two
// purchases at once can't both spend the same money). Returns false if it lost that race.
export async function spendCash(id: string, expectedCash: number, cash: number, buddy: Buddy): Promise<boolean> {
  if (!configured()) {
    const p = memory.get(id);
    if (!p || p.cash !== expectedCash) return false;
    Object.assign(p, { cash, buddy });
    return true;
  }
  const res = await rest(`?id=eq.${id}&cash=eq.${expectedCash}`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ cash, buddy }),
  });
  if (!res.ok) throw new Error(`spendCash ${res.status}`);
  return (await res.json()).length === 1;
}
