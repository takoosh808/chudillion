import menu from "@/content/menu.json";

export type MenuItem = (typeof menu)[number];
export const MENU: MenuItem[] = menu;
// A food order is capped so the Wall row (7 treats + the order) stays within the database's 20-item limit.
export const MAX_ITEMS = 13;

// Treats: what a Rarity Prompt answer pays out. The rarer the answer, the bigger the treat (10 to 200 calories).
// A treat's name is also the answer's rarity label everywhere, so no treat shares a name with a menu item.
// Not for sale, so they live apart from MENU; `byId` finds either kind for display.
export const TREATS: MenuItem[] = [
  { id: "treat-1", name: "Pickle Chip", price: 0, cal: 10, sprite: "salad", group: "Treats" },
  { id: "treat-2", name: "Mini Cookie", price: 0, cal: 40, sprite: "cookie", group: "Treats" },
  { id: "treat-3", name: "Nugget Pair", price: 0, cal: 80, sprite: "nuggets", group: "Treats" },
  { id: "treat-4", name: "Fry Scoop", price: 0, cal: 130, sprite: "fries", group: "Treats" },
  { id: "treat-5", name: "Mini Burger", price: 0, cal: 170, sprite: "burger", group: "Treats" },
  { id: "treat-g", name: "Golden Stack", price: 0, cal: 200, sprite: "bigburger", group: "Treats" },
];
export const treatFor = (tier: number, golden: boolean) => TREATS[golden ? 5 : tier - 1];

const menuById = new Map(MENU.map((m) => [m.id, m]));
export const byId = new Map([...MENU, ...TREATS].map((m) => [m.id, m]));

// Returns the total, or null if any item is unknown (treats can't be bought) or the order is too big.
export function priceOrder(ids: unknown): number | null {
  if (!Array.isArray(ids) || ids.length > MAX_ITEMS) return null;
  let total = 0;
  for (const id of ids) {
    const item = typeof id === "string" ? menuById.get(id) : undefined;
    if (!item) return null;
    total += item.price;
  }
  return total;
}
