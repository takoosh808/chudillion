import "server-only";
import type { RunSummary } from "./summary";

// The Wall is the only feature that needs a database. It talks to Supabase's REST API over
// fetch (no SDK, no connection pool to exhaust from serverless functions).

export type WallOrder = { nickname: string; items: string[]; total: number; created_at: string; run: RunSummary | null };
export type NewOrder = { day: string; device_id: string; nickname: string; items: string[]; total: number; run: RunSummary };

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const WALL_LIMIT = 150;

// shortcut: in-memory Wall when Supabase isn't configured, for local dev only; lost on restart.
const memory: (NewOrder & { created_at: string })[] = [];
const configured = () => {
  if (URL_ && KEY) return true;
  if (process.env.NODE_ENV === "production") throw new Error("Supabase is not configured");
  return false;
};

const headers = (extra: Record<string, string> = {}) => ({
  apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...extra,
});

// Safe to retry: one Order per device per day, duplicates are ignored.
export async function postOrder(order: NewOrder): Promise<void> {
  if (!configured()) {
    if (!memory.some((o) => o.day === order.day && o.device_id === order.device_id))
      memory.push({ ...order, created_at: new Date().toISOString() });
    return;
  }
  const res = await fetch(`${URL_}/rest/v1/orders?on_conflict=day,device_id`, {
    method: "POST",
    headers: headers({ Prefer: "resolution=ignore-duplicates,return=minimal" }),
    body: JSON.stringify(order),
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) throw new Error(`Wall insert failed: ${res.status}`);
}

export async function listOrders(day: string): Promise<{ orders: WallOrder[]; count: number }> {
  if (!configured()) {
    const today = memory.filter((o) => o.day === day).reverse();
    // Same public columns as the Supabase select: never expose device_id.
    const orders = today.slice(0, WALL_LIMIT).map(({ nickname, items, total, created_at, run }) => ({ nickname, items, total, created_at, run }));
    return { orders, count: today.length };
  }
  const q = new URLSearchParams({
    day: `eq.${day}`, select: "nickname,items,total,created_at,run", order: "created_at.desc", limit: String(WALL_LIMIT),
  });
  const res = await fetch(`${URL_}/rest/v1/orders?${q}`, {
    headers: headers({ Prefer: "count=estimated" }),
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) throw new Error(`Wall read failed: ${res.status}`);
  const count = Number(res.headers.get("content-range")?.split("/")[1]) || 0;
  return { orders: await res.json(), count };
}
