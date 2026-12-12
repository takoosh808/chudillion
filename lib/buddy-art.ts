// The Buddy's pixel art: a 32x32 chibi (big head, tiny body) whose body widens and whose hat changes with its stage.
// Cells are painted, then an outline pass wraps the whole silhouette in ink, so the art strings need no outlines.
export const SIZE = 32;
export type Cell = { x: number; y: number; c: string; eye?: boolean };

export const PAL: Record<string, string> = {
  O: "#1C1C1C", S: "#FCD0A8", C: "#C4CCB8", W: "#FCFCFC", w: "#D4D4D4", H: "#8B4A1B", R: "#D82800", r: "#A81000",
  Y: "#F8B800", G: "#38B838", B: "#883800", P: "#FF8CAC", U: "#3C78F8", T: "#FCA044", d: "#6B6B6B", E: "#1C1C1C",
  3: "#9858F8", 6: "#3CBCFC", 7: "#38B838", 8: "#FF8CAC", 9: "#3A3A3A", // shirt colours
};
const SHIRTS: Record<string, string> = { "shirt-blue": "6", "shirt-green": "7", "shirt-pink": "8", "shirt-purple": "3", "shirt-black": "9" };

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
const COSMETIC_HATS: Record<string, string[]> = {
  "hat-santa": ["..........WW....", ".......RRRRRW...", ".....RRRRRRR....", "...RRRRRRRRRR...", ".WWWWWWWWWWWWWW."],
  "hat-bee": ["..YY........YY..", "...O........O...", "....O......O...."],
  "hat-cowboy": [".....BBBBBB.....", "....BBBBBBBB....", "....BYYYYYYB....", ".BBBBBBBBBBBBBB."],
  "hat-ninja": ["....OOOOOOOO....", ".OOOOOwwwwOOOOOO"],
  "hat-pirate": [".....OOOOOO.....", "...OOOOWOOOOO...", ".OOOOOWWWOOOOOO.", "OOOOOOOOOOOOOOOO"],
  "hat-top": ["....OOOOOOOO....", "....OOOOOOOO....", "....ORRRRRRO....", "....OOOOOOOO....", "..OOOOOOOOOOOO.."],
  "hat-wizard": [".......3........", "......333.......", ".....33Y33......", "....3333333.....", "..333333333333.."],
};

export type Outfit = { hat?: string; shirt?: string };

export function drawBuddy(stage: number, chomp: boolean, outfit: Outfit = {}, arms = true): Cell[] {
  const cells = new Map<string, Cell>();
  const put = (x: number, y: number, c: string, eye = false) => cells.set(`${x},${y}`, { x, y, c, eye });
  const bone = stage === 0, chud = stage === 7;
  const skin = bone ? "W" : chud ? "C" : "S";
  const shirt = SHIRTS[outfit.shirt ?? ""] ?? "R";

  HEAD.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch !== ".") put(HEAD_X + rx, HEAD_Y + ry, ch === "S" ? skin : bone && ch === "H" ? "W" : ch);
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
  if (!bone) { f(2, 8, "P"); f(3, 8, "P"); f(12, 8, "P"); f(13, 8, "P"); } // blush
  if (chud) { for (const x of [3, 4, 5, 6, 9, 10, 11, 12]) f(x, 10, "d"); f(5, 9, "d"); f(10, 9, "d"); } // neckbeard

  // Body: an ellipse that widens 2px per stage, rows 18..26.
  const bw = 8 + 2 * stage;
  let l = 12, r = 19;
  for (let y = 18; y <= 26; y++) {
    const t = (y - 22) / 5.5;
    const w = Math.max(8, Math.round((bw * Math.sqrt(1 - t * t)) / 2) * 2);
    l = 16 - w / 2; r = 15 + w / 2;
    for (let x = l; x <= r; x++) put(x, y, bone ? (y % 2 ? "O" : "W") : y >= 25 ? "U" : y === 20 ? "Y" : shirt);
    if (bone) { put(15, y, "W"); put(16, y, "W"); }
    if (arms && y >= 20 && y <= 22) { put(l - 1, y, skin); put(r + 1, y, skin); } // little arms
  }
  // Legs and shoes. The stance widens with the body.
  const off = Math.min(6, 2 + stage), lx = 15 - off, rx = 16 + off;
  for (let y = 27; y <= 29; y++) for (const x of [lx - 1, lx, rx, rx + 1]) put(x, y, bone ? "W" : "U");
  for (const x of [lx - 2, lx - 1, lx]) put(x, 30, "B");
  for (const x of [rx, rx + 1, rx + 2]) put(x, 30, "B");

  const hat = (outfit.hat && COSMETIC_HATS[outfit.hat]) || HATS[stage];
  hat?.forEach((row, i) => [...row].forEach((ch, rx2) => { if (ch !== ".") put(HEAD_X + rx2, HEAD_Y + 1 - (hat.length - 1) + i, ch); }));

  // Outline pass: ink around the silhouette.
  const out: Cell[] = [...cells.values()];
  for (const { x, y } of [...cells.values()]) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (!cells.has(k)) { cells.set(k, { x: x + dx, y: y + dy, c: "O" }); out.push(cells.get(k)!); }
    }
  }
  return out;
}
