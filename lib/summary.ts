// A finished Run boiled down for the Wall and the share card. Built on the server from the signed log.
import type { Entry } from "./run";

export type RunSummary = {
  marks: string[]; // one code per prompt/trivia question, in play order (see calMark)
  banked: number; // cash earned from Trivia
  cal?: number; // calories of treats earned (absent on older Wall rows)
  golden: number; // Golden answers found
  checkouts: number; // Trivia Questions asked (field name kept for stored rows)
  checkoutsPassed: number;
};

// One code per question, drawn as a pixel sprite on screen (MarkSprite) and as plain text when shared (MARK_TEXT).
// G golden, 5..2 treat size, 0 missed, $ trivia right, x trivia wrong.
export const calMark = (cal: number, golden: boolean) =>
  golden ? "G" : cal >= 130 ? "5" : cal >= 80 ? "4" : cal >= 40 ? "3" : cal > 0 ? "2" : "0";

export const markOf = (e: Entry): string => (e.kind === "trivia" ? (e.pass ? "$" : "x") : calMark(e.cal, e.golden));

export const MARK_TEXT: Record<string, string> = { G: "*", "5": "#", "4": "=", "3": "-", "2": ".", "0": "_", $: "$", x: "x" };
export const markText = (codes: string[]) => codes.map((c) => MARK_TEXT[c] ?? "_").join("");

export function summarize(log: Entry[], bank: number): RunSummary {
  const trivia = log.filter((e) => e.kind === "trivia");
  return {
    marks: log.map(markOf),
    banked: bank,
    cal: log.reduce((sum, e) => sum + (e.kind === "prompt" ? e.cal : 0), 0),
    golden: log.filter((e) => e.kind === "prompt" && e.golden).length,
    checkouts: trivia.length,
    checkoutsPassed: trivia.filter((e) => e.kind === "trivia" && e.pass).length,
  };
}

export const MAX_SCORE = 7 * 200; // a Golden answer on all seven Rarity Prompts
export const MIN_PLAYERS = 30; // below this, a real percentage swings too much to mean anything

// "You beat X% of players". Until the day has enough ranked players, X is the score as a share of the maximum.
// `below` and `players` count ranked orders; `ranked` says the player's own order is one of them.
export function percentBeaten(score: number, { below, players }: { below: number; players: number }, ranked: boolean) {
  const others = players - (ranked ? 1 : 0);
  return Math.min(100, Math.floor(others < MIN_PLAYERS ? (100 * score) / MAX_SCORE : (100 * below) / others));
}

// The colour of an answer's pop-up, by the calories it earned. Each bracket includes its lower number.
export const rarityOf = (cal: number) =>
  cal >= 200 ? "gold" : cal >= 150 ? "epic" : cal >= 120 ? "rare" : cal >= 80 ? "uncommon" : "common";
