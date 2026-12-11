import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Run } from "./run";

// The whole Run lives in a signed cookie so gameplay needs no database (availability + scale).
// Signed, not encrypted: it may hold the player's own answers, never the answer lists. Rollback replay is possible and accepted:
// "one run per device per day" is best-effort, and nothing of real value is at stake.

export type Session = { v: 2; did: string; step: number; run: Run };

const COOKIE = "mcd_run";
const MAX_AGE = 60 * 60 * 48;

function keys(): string[] {
  const current = process.env.RUN_SECRET;
  if (!current) {
    if (process.env.NODE_ENV === "production") throw new Error("RUN_SECRET is not set");
    return ["dev-only-secret"];
  }
  // A previous key keeps in-progress runs valid while the secret is rotated.
  return [current, process.env.RUN_SECRET_PREVIOUS].filter((k): k is string => !!k);
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(body).digest("base64url");

function decode(raw: string | undefined): Session | null {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const given = Buffer.from(sig);
  const valid = keys().some((k) => {
    const expected = Buffer.from(sign(body, k));
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
  if (!valid) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString());
    return s?.v === 2 ? s : null; // older cookies predate the run log: start fresh
  } catch {
    return null;
  }
}

export async function readSession(): Promise<Session | null> {
  return decode((await cookies()).get(COOKIE)?.value);
}

export async function writeSession(s: Session) {
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body, keys()[0])}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export const newDeviceId = () => randomUUID();
