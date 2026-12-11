// shortcut: a small blocklist with leetspeak folding catches the obvious cases, not determined
// abuse. Upgrade to a maintained list or moderation queue if the Wall goes public at scale.
// Blocked anywhere in the name.
const BLOCKED = ["fuck", "shit", "cunt", "bitch", "nigg", "slut", "whore", "nazi", "hitler", "pussy", "penis", "vagina", "porn", "retard"];
// Blocked only as whole words, since they hide inside food words ("Spicy", "Grape", "Cocktail").
const BLOCKED_WORDS = ["fag", "rape", "dick", "cock", "kys", "kike", "spic", "chink"];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };

export const NICKNAME_RULE = "1–16 letters, numbers, spaces, - or _";

export function cleanNickname(raw: unknown): string | null {
  const name = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!/^[A-Za-z0-9 _-]{1,16}$/.test(name)) return null;
  const words = name.toLowerCase().replace(/[013457@$]/g, (c) => LEET[c]).split(/[^a-z]+/);
  const joined = words.join("");
  const rude = BLOCKED.some((w) => joined.includes(w)) || words.some((w) => BLOCKED_WORDS.includes(w));
  return rude ? null : name;
}
