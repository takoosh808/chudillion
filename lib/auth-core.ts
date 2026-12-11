import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cleanNickname } from "./nickname.ts";

// Passwords are stored as salted scrypt hashes, never reversible, never logged.
const KEYLEN = 64;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const scrypt = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scryptCb(pw.normalize("NFKC"), salt, KEYLEN, COST, (e, k) => (e ? reject(e) : resolve(k))));

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16);
  return { salt: salt.toString("base64url"), hash: (await scrypt(password, salt)).toString("base64url") };
}

export async function verifyPassword(password: string, stored: { salt: string; hash: string } | null): Promise<boolean> {
  // Unknown users still pay for one hash, so response time doesn't reveal which usernames exist.
  const salt = Buffer.from(stored?.salt ?? "AAAAAAAAAAAAAAAAAAAAAA", "base64url");
  const given = await scrypt(password, salt);
  const real = Buffer.from(stored?.hash ?? "", "base64url");
  return !!stored && real.length === given.length && timingSafeEqual(real, given);
}

export const USERNAME_RULE = "3-16 letters, numbers, - or _, nothing rude";
export const PASSWORD_RULE = "8 to 128 characters";

// Returns the cleaned username, or null.
export function cleanUsername(raw: unknown): string | null {
  const name = String(raw ?? "").trim();
  return /^[A-Za-z0-9_-]{3,16}$/.test(name) && cleanNickname(name) ? name : null;
}

export const validPassword = (raw: unknown): raw is string => typeof raw === "string" && raw.length >= 8 && raw.length <= 128;

// Failed-login lockout: after MAX_FAILS in a row the account refuses logins for LOCK_MS.
export const MAX_FAILS = 5;
export const LOCK_MS = 15 * 60_000;
