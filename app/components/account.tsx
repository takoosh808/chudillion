"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { Buddy } from "@/lib/buddy";

// Who is playing (account or guest), shared by every screen. The server is the source of truth for the wallet and Buddy;
// this is just a cache of GET /api/me that screens update when a response hands them something newer.
export type Me = { username: string; cash: number; buddy: Buddy; tester?: boolean; guest?: boolean };
type State = { me: Me | null; ready: boolean };

const WAITING: State = { me: null, ready: false };
let state = WAITING;
let started = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function setMe(me: Me | null) {
  state = { me, ready: true };
  listeners.forEach((fn) => fn());
}

export const refreshMe = () =>
  fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setMe, () => setMe(null));

export function useMe(): State {
  const s = useSyncExternalStore(subscribe, () => state, () => WAITING);
  useEffect(() => { if (!started) { started = true; refreshMe(); } }, []);
  return s;
}

export async function logOut() {
  await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }).catch(() => {});
  await refreshMe(); // back to this browser's guest
}
