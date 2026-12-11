// A finished Run boiled down for the Wall and the share card. Built on the server from the signed log.
import type { Entry } from "./run";

export type RunSummary = {
  marks: string[]; // one emoji per prompt/checkout, in play order
  banked: number;
  golden: number; // Golden answers found
  checkouts: number;
  checkoutsPassed: number;
};

export const markOf = (e: Entry): string | null =>
  e.kind === "checkout" ? (e.pass ? "💰" : "💸")
  : e.kind === "prompt" ? (e.golden ? "🌟" : e.earned >= 4 ? "🍔" : e.earned >= 2 ? "🍟" : e.earned === 1 ? "🥤" : "⬛")
  : null;

export function summarize(log: Entry[], bank: number): RunSummary {
  const checkouts = log.filter((e) => e.kind === "checkout");
  return {
    marks: log.map(markOf).filter((m): m is string => m !== null),
    banked: bank,
    golden: log.filter((e) => e.kind === "prompt" && e.golden).length,
    checkouts: checkouts.length,
    checkoutsPassed: checkouts.filter((e) => e.kind === "checkout" && e.pass).length,
  };
}
