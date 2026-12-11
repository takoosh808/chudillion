import "server-only";
import type { Acceptable } from "./match";

// Daily content holds the answers, so it is only ever loaded on the server.

export type Answer = Acceptable & { tier: 1 | 2 | 3 | 4 | 5 };
export type Prompt = { text: string; answers: Answer[]; golden: string };
export type Checkout = { text: string; answers: Acceptable[] };
export type DayContent = { prompts: Prompt[]; checkouts: Checkout[] };

export const GOLDEN_VALUE = 10;
export const TIER_NAMES = ["", "Dollar Item", "Small Meal", "Medium Meal", "Large Meal", "Extra Value Meal"];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const utcDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// A day is playable only if it is "today" somewhere on Earth (UTC-12 .. UTC+14).
export function isPlayableDay(day: string, now = Date.now()): boolean {
  const HOUR = 3_600_000;
  return DAY.test(day) && day >= utcDate(now - 12 * HOUR) && day <= utcDate(now + 14 * HOUR);
}

export async function loadDay(day: string): Promise<DayContent | null> {
  if (!DAY.test(day)) return null; // also blocks path tricks in the import below
  try {
    return (await import(`../content/days/${day}.json`)).default as DayContent;
  } catch {
    return null;
  }
}

export const valueOf = (prompt: Prompt, answer: Answer) =>
  answer.text === prompt.golden ? GOLDEN_VALUE : answer.tier;

export const tierName = (prompt: Prompt, answer: Answer) =>
  answer.text === prompt.golden ? "Golden" : TIER_NAMES[answer.tier];
