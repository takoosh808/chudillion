import menu from "@/content/menu.json";

export type MenuItem = (typeof menu)[number];
export const MENU: MenuItem[] = menu;
export const byId = new Map(MENU.map((m) => [m.id, m]));
export const MAX_ITEMS = 20;

// Returns the total, or null if any item is unknown or the order is too big.
export function priceOrder(ids: unknown): number | null {
  if (!Array.isArray(ids) || ids.length > MAX_ITEMS) return null;
  let total = 0;
  for (const id of ids) {
    const item = typeof id === "string" ? byId.get(id) : undefined;
    if (!item) return null;
    total += item.price;
  }
  return total;
}
