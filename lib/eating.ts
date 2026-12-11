// How the Buddy eats each kind of food in the feeding show. Keyed by the item's sprite, so every menu item and treat is covered.
export type EatKind = "sip" | "big" | "quick" | "lick";
export type Eat = { kind: EatKind; bites: number; ms: number; verb: string };

const sip: Eat = { kind: "sip", bites: 3, ms: 900, verb: "Slurp" };
const lick: Eat = { kind: "lick", bites: 3, ms: 800, verb: "Lick" };
const quick: Eat = { kind: "quick", bites: 4, ms: 700, verb: "Munch" };
const big: Eat = { kind: "big", bites: 3, ms: 1000, verb: "Chomp" };
const devour: Eat = { kind: "big", bites: 5, ms: 1400, verb: "Devour" };

const STYLES: Record<string, Eat> = {
  drink: sip, coffee: sip, shake: sip, water: sip,
  sundae: lick, cone: lick,
  fries: quick, nuggets: quick, rings: quick, hashbrown: quick, salad: quick, cookie: quick, tenders: quick, muffin: quick,
  burger: big, bigburger: big, rib: big, hotdog: big, wrap: big, chicken: big, pie: big, hotcakes: big,
  box: devour,
};

export const eatStyle = (sprite: string): Eat => STYLES[sprite] ?? big;

// The whole show never runs longer than this, however much was bought: a big order just eats faster.
export const MAX_SHOW_MS = 9_000;

export function eatPlan(sprites: string[]): Eat[] {
  const raw = sprites.map(eatStyle);
  const total = raw.reduce((sum, e) => sum + e.ms, 0);
  const k = total > MAX_SHOW_MS ? MAX_SHOW_MS / total : 1;
  return raw.map((e) => ({ ...e, ms: Math.round(e.ms * k) }));
}
