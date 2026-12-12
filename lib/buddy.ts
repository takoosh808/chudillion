// The Buddy: a character the player feeds their Order to. It only ever gets bigger.
// `owned` and the worn `hat`/`shirt` are cosmetic ids from lib/cosmetics.ts; `gender` and `skin` are free choices (lib/buddy-art.ts).
export type Buddy = { weight: number; fed: string[]; owned?: string[]; hat?: string; shirt?: string; gender?: "boy" | "girl"; skin?: string };

export const START_WEIGHT = 80;
const CAL_PER_LB = 100; // wildly unscientific on purpose, so one feast shows

// Each title starts at its weight (lb).
const TITLES: [number, string][] = [
  [0, "Skeleton"], [100, "Twig"], [130, "Snacker"], [170, "Tubby"], [220, "Chunky"],
  [290, "Hefty"], [380, "Big Boned"], [440, "Chud"], [500, "Mega Unit"], [650, "Absolute Unit"],
];

// Every rank and the weight it starts at (Skeleton starts at the starting weight), for the dev weight control.
export const RANKS = TITLES.map(([from, name]) => ({ name, from: Math.max(from, START_WEIGHT) }));

export function titleFor(weight: number) {
  let stage = 0;
  while (stage + 1 < TITLES.length && weight >= TITLES[stage + 1][0]) stage++;
  return { name: TITLES[stage][1], stage, from: Math.max(TITLES[stage][0], START_WEIGHT), next: TITLES[stage + 1]?.[0] ?? null };
}

// Feeding is once per Day; a second feed the same Day changes nothing.
export function feed(b: Buddy, day: string, calories: number[]): Buddy {
  if (b.fed.includes(day)) return b;
  const gain = Math.round(calories.reduce((a, c) => a + c, 0) / CAL_PER_LB);
  return { ...b, weight: b.weight + gain, fed: [...b.fed, day].slice(-60) };
}

// Buying a cosmetic also puts it on, replacing whatever of that kind was worn.
export function addCosmetics(b: Buddy, bought: { id: string; kind: "hat" | "shirt" }[]): Buddy {
  const next = { ...b, owned: [...new Set([...(b.owned ?? []), ...bought.map((c) => c.id)])] };
  for (const c of bought) next[c.kind] = c.id;
  return next;
}
