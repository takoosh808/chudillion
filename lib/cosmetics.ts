// Things money can buy for the Buddy. Owned and worn items live on the player's device, like the Buddy itself.
export type Cosmetic = { id: string; name: string; price: number; kind: "hat" | "shirt" };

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
