// Things money can buy for the Buddy. Twelve classics, then 25 more hat shapes in two colours each and ten shirt
// patterns in five colourways each. Their pixel art is here and in lib/buddy-art.ts. Ids are saved on players, so never rename one.
export type Cosmetic = { id: string; name: string; price: number; kind: "hat" | "shirt" };

// Hat art: 16 wide like the head, ending on head row 1. `drop` rows hang lower than that (ear pieces).
// 1 and 2 are the two colours a variant fills in (keys of PAL in buddy-art.ts); other letters are fixed.
type Variant = [name: string, one: string, two: string];
type Shape = { id: string; price: number; drop?: number; rows: string[]; variants: [Variant, Variant] };
export const HAT_SHAPES: Shape[] = [
  { id: "headband", price: 5, rows: ["..111111111111..", ".22222222222222."], variants: [["Red Sweatband", "R", "W"], ["Lime Sweatband", "L", "t"]] },
  { id: "cap", price: 6, rows: ["....11111111....", "..111111111111..", ".11111122111111.", ".222222222222222"], variants: [["Blue Cap", "U", "W"], ["Green Cap", "G", "Y"]] },
  { id: "beanie", price: 6, rows: [".......22.......", "....11111111....", "..111111111111..", "..222222222222.."], variants: [["Orange Beanie", "o", "W"], ["Navy Beanie", "n", "6"]] },
  { id: "bow", price: 6, rows: ["..11......11....", "..1111..1111....", "..11112211111...", "..11......11...."], variants: [["Pink Bow", "P", "R"], ["Sky Bow", "6", "U"]] },
  { id: "flower", price: 7, rows: [".........11.....", "........1221....", ".........11.....", ".........G......"], variants: [["Daisy", "W", "Y"], ["Poppy", "R", "O"]] },
  { id: "bucket", price: 7, rows: ["....11111111....", "....11111111....", "...2222222222...", ".11111111111111."], variants: [["Khaki Bucket Hat", "M", "B"], ["Teal Bucket Hat", "t", "W"]] },
  { id: "cat", price: 8, rows: ["..1..........1..", "..11........11..", "..121......121..", "..1111....1111.."], variants: [["Black Cat Ears", "O", "P"], ["Ginger Cat Ears", "o", "W"]] },
  { id: "beret", price: 8, rows: [".........1......", ".....1111111....", "...11111111111..", "....2222222222.."], variants: [["Red Beret", "R", "m"], ["Black Beret", "O", "d"]] },
  { id: "party", price: 8, rows: [".......2........", "......111.......", ".....12211......", "....1111221.....", "...221111111...."], variants: [["Lime Party Hat", "L", "P"], ["Purple Party Hat", "3", "Y"]] },
  { id: "fez", price: 8, rows: [".....111112.....", ".....111112.....", "....1111111.2...", "....1111111....."], variants: [["Red Fez", "R", "Y"], ["Blue Fez", "n", "W"]] },
  { id: "bunny", price: 9, rows: ["...11......11...", "..1221....1221..", "..1221....1221..", "..1221....1221..", "...11......11..."], variants: [["White Bunny Ears", "W", "P"], ["Brown Bunny Ears", "B", "T"]] },
  { id: "earmuffs", price: 9, drop: 5, rows: ["....22222222....", "..22........22..", ".2............2.", "11............11", "111..........111", "11............11"], variants: [["Pink Earmuffs", "P", "d"], ["Teal Earmuffs", "t", "W"]] },
  { id: "horns", price: 9, rows: ["..1..........1..", "..11........11..", "..111......111..", "...22......22..."], variants: [["Devil Horns", "R", "m"], ["Bone Horns", "W", "w"]] },
  { id: "headphones", price: 10, drop: 5, rows: ["....11111111....", "..11........11..", ".1............1.", "22............22", "22............22", "22............22"], variants: [["Black Headphones", "O", "R"], ["White Headphones", "W", "6"]] },
  { id: "mohawk", price: 10, rows: [".......12.......", "......112.......", "......1112......", ".....11112......"], variants: [["Red Mohawk", "R", "r"], ["Green Mohawk", "L", "G"]] },
  { id: "propeller", price: 10, rows: ["....222..222....", ".......OO.......", "....11YYYY11....", "..111YYYYYY111..", ".11111YYYY11111."], variants: [["Red Propeller Cap", "R", "U"], ["Lime Propeller Cap", "L", "3"]] },
  { id: "sombrero", price: 11, rows: ["......1111......", ".....111111.....", ".....222222.....", "1111111111111111", ".22222222222222."], variants: [["Straw Sombrero", "Y", "R"], ["Black Sombrero", "O", "Y"]] },
  { id: "frog", price: 11, rows: ["..111......111..", ".1WO1......1OW1.", ".1111111111111..", "..222222222222.."], variants: [["Frog Hood", "G", "7"], ["Purple Frog Hood", "3", "8"]] },
  { id: "fries", price: 11, rows: ["...Y.Y.YY.Y.....", "...YYYYYYYYY....", "...111111111....", "...112222111....", "....1111111....."], variants: [["Fry Box Hat", "R", "Y"], ["Blue Fry Box Hat", "U", "W"]] },
  { id: "egg", price: 12, rows: ["......WWW.......", "...WW1111WW.....", ".WWW122221WWWW..", "WWWWWWWWWWWWWWW."], variants: [["Fried Egg", "Y", "o"], ["Green Egg", "L", "G"]] },
  { id: "grad", price: 12, rows: [".......11.......", "...1111111111...", ".11111111111112.", "...1111111111.2.", "....11111111..22"], variants: [["Grad Cap", "O", "Y"], ["Blue Grad Cap", "n", "W"]] },
  { id: "viking", price: 13, rows: ["W..............W", "WW...111111...WW", ".WW11111111111WW", "..1111111111111.", "..222222222222.."], variants: [["Viking Helmet", "d", "B"], ["Gold Viking Helmet", "Y", "M"]] },
  { id: "unicorn", price: 14, rows: [".......1........", ".......2........", "......11........", "......222.......", ".....1111.......", "..PPPPPPPPPPPP.."], variants: [["Unicorn Horn", "Y", "W"], ["Frost Unicorn Horn", "6", "W"]] },
  { id: "tiara", price: 16, rows: [".......22.......", "..1....11....1..", "..11..1111..11..", "..111111111111.."], variants: [["Ruby Tiara", "Y", "R"], ["Sapphire Tiara", "w", "U"]] },
  { id: "halo", price: 18, rows: ["....11111111....", "...1........1...", "....22222222....", "................", "................", "................", "................"], variants: [["Gold Halo", "Y", "M"], ["Silver Halo", "W", "w"]] },
];

// Shirt patterns. dx runs -8..7 from the middle of the body, dy 0..6 down from the collar; true paints the accent colour.
const stamp = (rows: string[]) => (dx: number, dy: number) => rows[dy - 2]?.[dx + 2] === "X";
export const SHIRT_PATTERNS: { id: string; name: string; price: number; accent: (dx: number, dy: number) => boolean }[] = [
  { id: "stripes", name: "Stripes", price: 4, accent: (_, dy) => dy % 2 === 1 },
  { id: "pins", name: "Pinstripes", price: 4, accent: (dx) => (dx + 9) % 3 === 0 },
  { id: "dots", name: "Dots", price: 5, accent: (dx, dy) => (dx + 9) % 3 === 0 && dy % 2 === 1 },
  { id: "half", name: "Split", price: 5, accent: (dx) => dx >= 0 },
  { id: "checks", name: "Checks", price: 6, accent: (dx, dy) => (((dx + 8) >> 1) + (dy >> 1)) % 2 === 1 },
  { id: "zigzag", name: "Zigzag", price: 6, accent: (dx, dy) => dy === 2 + (((dx + 8) % 4) >> 1) || dy === 5 + (((dx + 8) % 4) >> 1) },
  { id: "sash", name: "Sash", price: 7, accent: (dx, dy) => dx + dy === 1 || dx + dy === 2 },
  { id: "heart", name: "Heart", price: 8, accent: stamp(["X.X.", "XXXX", ".XX."]) },
  { id: "star", name: "Star", price: 9, accent: stamp([".XX.", "XXXX", ".XX.", "X..X"]) },
  { id: "tie", name: "Tie", price: 10, accent: (dx, dy) => ((dx === -1 || dx === 0) && dy <= 5) || (dy === 0 && dx >= -3 && dx <= 2) },
];
export const COLOURWAYS: [id: string, name: string, base: string, accent: string][] = [
  ["candy", "Candy", "R", "W"], ["ocean", "Ocean", "n", "6"], ["forest", "Forest", "7", "L"], ["sunset", "Sunset", "o", "Y"], ["grape", "Grape", "3", "8"],
];

export const COSMETICS: Cosmetic[] = [
  { id: "hat-santa", name: "Santa Hat", price: 5, kind: "hat" },
  { id: "hat-bee", name: "Bee Antennae", price: 6, kind: "hat" },
  { id: "hat-cowboy", name: "Cowboy Hat", price: 6, kind: "hat" },
  { id: "hat-ninja", name: "Ninja Band", price: 7, kind: "hat" },
  { id: "hat-pirate", name: "Pirate Hat", price: 8, kind: "hat" },
  { id: "hat-top", name: "Top Hat", price: 10, kind: "hat" },
  { id: "hat-wizard", name: "Wizard Hat", price: 12, kind: "hat" },
  { id: "shirt-blue", name: "Blue Tee", price: 4, kind: "shirt" },
  { id: "shirt-green", name: "Green Tee", price: 4, kind: "shirt" },
  { id: "shirt-pink", name: "Pink Tee", price: 4, kind: "shirt" },
  { id: "shirt-purple", name: "Purple Tee", price: 5, kind: "shirt" },
  { id: "shirt-black", name: "Black Tee", price: 6, kind: "shirt" },
  ...HAT_SHAPES.flatMap((h) => h.variants.map(([name], i): Cosmetic => ({ id: `hat-${h.id}${i ? "2" : ""}`, name, price: h.price, kind: "hat" }))),
  ...SHIRT_PATTERNS.flatMap((p) => COLOURWAYS.map(([id, colour]): Cosmetic => ({ id: `shirt-${p.id}-${id}`, name: `${colour} ${p.name}`, price: p.price, kind: "shirt" }))),
];
export const cosmeticById = new Map(COSMETICS.map((c) => [c.id, c]));

// Returns the total, or null for unknown or repeated ids.
export function priceCosmetics(ids: unknown): number | null {
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length) return null;
  let total = 0;
  for (const id of ids) {
    const c = typeof id === "string" ? cosmeticById.get(id) : undefined;
    if (!c) return null;
    total += c.price;
  }
  return total;
}
