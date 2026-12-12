// The Buddy's pixel art: a 32x32 chibi (big head, tiny body) whose body widens and whose hat changes with its stage.
// Cells are painted, then an outline pass wraps the whole silhouette in ink, so the art strings need no outlines.
import { COLOURWAYS, HAT_SHAPES, SHIRT_PATTERNS } from "./cosmetics.ts";

export const SIZE = 32;
export type Cell = { x: number; y: number; c: string; eye?: boolean };

export const PAL: Record<string, string> = {
  O: "#1C1C1C", S: "#FCD0A8", C: "#C4CCB8", W: "#FCFCFC", w: "#D4D4D4", H: "#8B4A1B", R: "#D82800", r: "#A81000",
  Y: "#F8B800", G: "#38B838", B: "#883800", P: "#FF8CAC", U: "#3C78F8", T: "#FCA044", d: "#6B6B6B", E: "#1C1C1C",
  3: "#9858F8", 6: "#3CBCFC", 7: "#38B838", 8: "#FF8CAC", 9: "#3A3A3A", // shirt colours
  a: "#ECAC78", b: "#C8844C", c: "#A06030", e: "#7C4424", h: "#2A1608", // skin tones and dark hair
  o: "#F87800", n: "#203878", L: "#B8F818", m: "#881400", t: "#00A8A8", M: "#AC7C00",
};
// A shirt gives the colour of each body pixel (dx from the middle, dy down from the collar).
type Paint = (dx: number, dy: number) => string;
const plain = (colour: string): Paint => (_, dy) => (dy === 2 ? "Y" : colour); // one colour with the yellow trim
const DEFAULT_SHIRT = plain("R");
const SHIRTS: Record<string, Paint> = {
  "shirt-blue": plain("6"), "shirt-green": plain("7"), "shirt-pink": plain("8"), "shirt-purple": plain("3"), "shirt-black": plain("9"),
};
for (const p of SHIRT_PATTERNS) for (const [id, , base, accent] of COLOURWAYS) SHIRTS[`shirt-${p.id}-${id}`] = (dx, dy) => (p.accent(dx, dy) ? accent : base);

// Head: 16 wide, 11 tall. H hair, S skin (swapped for bone or Chud grey below).
const HEAD = [
  "....HHHHHHHH....",
  "..HHHHHHHHHHHH..",
  ".HHHHHHHHHHHHHH.",
  "HHHHHHHHHHHHHHHH",
  "HHSSSSSSSSSSSSHH",
  "SSSSSSSSSSSSSSSS",
  "SSSSSSSSSSSSSSSS",
  "SSSSSSSSSSSSSSSS",
  "SSSSSSSSSSSSSSSS",
  ".SSSSSSSSSSSSSS.",
  "...SSSSSSSSSS...",
];
const HEAD_X = 8, HEAD_Y = 7;

// Hats are 16 wide like the head and end on head row 1 (y = 8). Index = stage; null = bare.
const HATS: (string[] | null)[] = [
  null,
  [".....GG..GG.....", "......GGGG......", ".......GG......."], // Twig: a sprout
  ["....RRRRRRRR....", "..RRRRRRRRRRRR..", ".RRRRRRRRRRRRRRR", ".rrrrrrrrrrrrrrr"], // Snacker: cap with a brim
  ["......WWWW......", "....YYYYYYYY....", "..YYYYYYYYYYYY..", "..rrrrrrrrrrrr.."], // Tubby: beanie
  ["....WWW..WWW....", "...WWWWWWWWWW...", "...WWWWWWWWWW...", "...wwwwwwwwww...", "...wwwwwwwwww..."], // Chunky: chef hat
  ["........P.......", ".......PPP......", "......PYPPP.....", ".....PPPPYPP....", "....PPPPPPPPP..."], // Hefty: party hat
  ["....TTTTTTTT....", "..TTWTTTTWTTTT..", ".TTTTTTWTTTTTTT.", ".BBBBBBBBBBBBBB."], // Big Boned: burger bun
  ["................", ".....dddddd.....", "....dddddddd....", "..dddddddddddd..", ".dddddddddddddd."], // Chud: fedora (brim row ends on the head)
  ["....YYYYYYYY....", "...YYYYYYYYYY...", "..YYYYYYYYYYYY..", ".OOOOOOOOOOOOOO."], // Mega Unit: hard hat
  ["..Y..Y.YY.Y..Y..", "..YY.YYYYYY.YY..", "..YYYYYYYYYYYY..", "..YYRYYYYYYRYY..", "..YYYYYYYYYYYY.."], // Absolute Unit: gold crown
];

// Bought hats replace the rank's hat. Same 16-wide layout as HATS.
const CLASSIC_HATS: Record<string, string[]> = {
  "hat-santa": ["..........WW....", ".......RRRRRW...", ".....RRRRRRR....", "...RRRRRRRRRR...", ".WWWWWWWWWWWWWW."],
  "hat-bee": ["..YY........YY..", "...O........O...", "....O......O...."],
  "hat-cowboy": [".....BBBBBB.....", "....BBBBBBBB....", "....BYYYYYYB....", ".BBBBBBBBBBBBBB."],
  "hat-ninja": ["....OOOOOOOO....", ".OOOOOwwwwOOOOOO"],
  "hat-pirate": [".....OOOOOO.....", "...OOOOWOOOOO...", ".OOOOOWWWOOOOOO.", "OOOOOOOOOOOOOOOO"],
  "hat-top": ["....OOOOOOOO....", "....OOOOOOOO....", "....ORRRRRRO....", "....OOOOOOOO....", "..OOOOOOOOOOOO.."],
  "hat-wizard": [".......3........", "......333.......", ".....33Y33......", "....3333333.....", "..333333333333.."],
};

const COSMETIC_HATS: Record<string, { rows: string[]; drop: number }> = Object.fromEntries([
  ...Object.entries(CLASSIC_HATS).map(([id, rows]) => [id, { rows, drop: 0 }]),
  ...HAT_SHAPES.flatMap((h) => h.variants.map(([, one, two], i) => [
    `hat-${h.id}${i ? "2" : ""}`, { rows: h.rows.map((r) => r.replaceAll("1", one).replaceAll("2", two)), drop: h.drop ?? 0 },
  ])),
]);

// Ink around a silhouette. Adds the new cells to `cells` and returns everything.
function outline(cells: Map<string, Cell>): Cell[] {
  const out: Cell[] = [...cells.values()];
  for (const { x, y } of [...cells.values()]) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (!cells.has(k)) { cells.set(k, { x: x + dx, y: y + dy, c: "O" }); out.push(cells.get(k)!); }
    }
  }
  return out;
}

// A small picture of one cosmetic on its own, for the shop: the hat, or a T-shirt cut from the pattern.
const TEE = ["..XX....XX..", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "..XXXXXXXX..", "..XXXXXXXX..", "..XXXXXXXX..", "..XXXXXXXX.."];
export function cosmeticCells(id: string): Cell[] {
  const cells = new Map<string, Cell>();
  const hat = COSMETIC_HATS[id], paint = SHIRTS[id];
  (hat?.rows ?? (id in SHIRTS ? TEE : [])).forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== ".") cells.set(`${x},${y}`, { x, y, c: hat ? ch : paint(x - 6, y - 1) });
  }));
  return outline(cells);
}

// Free looks. `skin` and `hair` are PAL keys; the first skin is what a Buddy starts with.
export const SKINS: Record<string, { name: string; skin: string; hair: string }> = {
  light: { name: "Light", skin: "S", hair: "H" },
  peach: { name: "Peach", skin: "a", hair: "H" },
  tan: { name: "Tan", skin: "b", hair: "h" },
  brown: { name: "Brown", skin: "c", hair: "h" },
  deep: { name: "Deep", skin: "e", hair: "h" },
};
export const GENDERS = ["boy", "girl"] as const;

export type Outfit = { hat?: string; shirt?: string; gender?: (typeof GENDERS)[number]; skin?: string };

export function drawBuddy(stage: number, chomp: boolean, outfit: Outfit = {}, arms = true): Cell[] {
  const cells = new Map<string, Cell>();
  const put = (x: number, y: number, c: string, eye = false) => cells.set(`${x},${y}`, { x, y, c, eye });
  const bone = stage === 0, chud = stage === 7;
  const tone = SKINS[outfit.skin ?? ""] ?? SKINS.light;
  const girl = outfit.gender === "girl";
  const skin = bone ? "W" : chud ? "C" : tone.skin; // Skeleton is bare bone and Chud goes grey, whatever was picked
  const hair = bone && !girl ? "W" : tone.hair;
  const shirt = SHIRTS[outfit.shirt ?? ""] ?? DEFAULT_SHIRT;

  HEAD.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch !== ".") put(HEAD_X + rx, HEAD_Y + ry, ch === "S" ? skin : hair);
  }));
  // Face. Eyes are big and low-set; the white pixel in each is the cute part.
  const f = (x: number, y: number, c: string, eye = false) => put(HEAD_X + x, HEAD_Y + y, c, eye);
  if (chomp) {
    f(3, 6, "E", true); f(4, 5, "E", true); f(11, 5, "E", true); f(12, 6, "E", true); // happy ^ ^ eyes
    f(7, 9, "r"); f(8, 9, "r"); f(7, 10, "R"); f(8, 10, "R"); // open mouth
  } else {
    for (const x of [3, 11]) { f(x, 5, "E", true); f(x + 1, 5, "E", true); f(x, 6, "W", true); f(x + 1, 6, "E", true); f(x, 7, "E", true); f(x + 1, 7, "E", true); }
    f(6, 9, "E"); f(9, 9, "E"); f(7, 10, "E"); f(8, 10, "E"); // tiny smile
  }
  if (girl) {
    // Long hair down both sides of the face, and lashes.
    for (let y = 4; y <= 10; y++) for (const x of [-1, 0, 15, 16]) f(x, y, hair);
    if (!chomp) { f(2, 5, "E", true); f(13, 5, "E", true); }
  }
  if (!bone) { f(2, 8, "P"); f(3, 8, "P"); f(12, 8, "P"); f(13, 8, "P"); } // blush
  if (chud) { for (const x of [3, 4, 5, 6, 9, 10, 11, 12]) f(x, 10, "d"); f(5, 9, "d"); f(10, 9, "d"); } // neckbeard

  // Body: an ellipse that widens 2px per stage, rows 18..26.
  const bw = 8 + 2 * stage;
  let l = 12, r = 19;
  for (let y = 18; y <= 26; y++) {
    const t = (y - 22) / 5.5;
    const w = Math.max(8, Math.round((bw * Math.sqrt(1 - t * t)) / 2) * 2);
    l = 16 - w / 2; r = 15 + w / 2;
    for (let x = l; x <= r; x++) put(x, y, bone ? (y % 2 ? "O" : "W") : y >= 25 ? "U" : shirt(x - 16, y - 18));
    if (bone) { put(15, y, "W"); put(16, y, "W"); }
    if (arms && y >= 20 && y <= 22) { put(l - 1, y, skin); put(r + 1, y, skin); } // little arms
  }
  // Legs and shoes. The stance widens with the body.
  const off = Math.min(6, 2 + stage), lx = 15 - off, rx = 16 + off;
  for (let y = 27; y <= 29; y++) for (const x of [lx - 1, lx, rx, rx + 1]) put(x, y, bone ? "W" : "U");
  for (const x of [lx - 2, lx - 1, lx]) put(x, 30, "B");
  for (const x of [rx, rx + 1, rx + 2]) put(x, 30, "B");

  const bought = outfit.hat ? COSMETIC_HATS[outfit.hat] : undefined;
  const hat = bought?.rows ?? HATS[stage];
  hat?.forEach((row, i) => [...row].forEach((ch, rx2) => { if (ch !== ".") put(HEAD_X + rx2, HEAD_Y + 1 + (bought?.drop ?? 0) - (hat.length - 1) + i, ch); }));

  return outline(cells);
}
