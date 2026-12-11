import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Run } from "./run";

// The whole Run lives in a signed cookie so gameplay needs no database (availability + scale).
// Signed, not encrypted: it may hold the player's own answers, never the answer lists. Rollback replay is possible and accepted:
// "one run per device per day" is best-effort, and nothing of real value is at stake.

export type Session = { v: 3; did: string; step: number; run: Run };

// __Host- makes browsers refuse the cookie unless it is Secure, path=/ and has no Domain, so no subdomain can plant one.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-mcd_run" : "mcd_run";
const MAX_AGE = 60 * 60 * 48;

function keys(): string[] {
  const current = process.env.RUN_SECRET;
  if (!current) {
    if (process.env.NODE_ENV === "production") throw new Error("RUN_SECRET is not set");
    return ["dev-only-secret"];
  }
  // A previous key keeps in-progress runs valid while the secret is rotated.
  if (process.env.NODE_ENV === "production" && current.length < 32) throw new Error("RUN_SECRET must be at least 32 characters");
  return [current, process.env.RUN_SECRET_PREVIOUS].filter((k): k is string => !!k);
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(body).digest("base64url");

// Sign any JSON value into a cookie-safe string, and check one back. Shared by the run cookie and the login cookie.
export const seal = (value: unknown) => {
  const body = Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${body}.${sign(body, keys()[0])}`;
};
export function unseal(raw: string | undefined): unknown {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const given = Buffer.from(sig);
  const valid = keys().some((k) => {
    const expected = Buffer.from(sign(body, k));
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
  if (!valid) return null;
  try { return JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return null; }
}

function decode(raw: string | undefined): Session | null {
  const s = unseal(raw) as Session | null;
  return s?.v === 3 ? s : null; // older cookies use the retired Tray rules: start fresh
}

export async function readSession(): Promise<Session | null> {
  return decode((await cookies()).get(COOKIE)?.value);
}

export async function writeSession(s: Session) {
  (await cookies()).set(COOKIE, seal(s), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

