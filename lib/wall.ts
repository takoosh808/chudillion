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

export const TOP_LIMIT = 10;
export type TopScore = { nickname: string; cal: number };

// The day's best scores (calories earned from answers, not bought food), ranked over every order, not just the newest.
// shortcut: sorts one day's rows on each uncached read; add an index on (day, (run->'cal')) if a day gets very large.
export async function topScores(day: string): Promise<TopScore[]> {
  let rows: { nickname: string; run: RunSummary | null }[];
  if (!configured()) {
    rows = memory.filter((o) => o.day === day).sort((a, b) => (b.run.cal ?? 0) - (a.run.cal ?? 0)).slice(0, TOP_LIMIT);
  } else {
    const q = new URLSearchParams({ day: `eq.${day}`, select: "nickname,run", order: "run->cal.desc.nullslast,created_at.asc", limit: String(TOP_LIMIT) });
    const res = await fetch(`${URL_}/rest/v1/orders?${q}`, { headers: headers(), signal: AbortSignal.timeout(5_000) });
    if (!res.ok) throw new Error(`Leaderboard read failed: ${res.status}`);
    rows = await res.json();
  }
  return rows.map((r) => ({ nickname: r.nickname, cal: r.run?.cal ?? 0 }));
}

// How many ranked orders the day has, and how many scored under `score`.
export async function standing(day: string, score: number): Promise<{ players: number; below: number }> {
  if (!configured()) {
    const today = memory.filter((o) => o.day === day);
    return { players: today.length, below: today.filter((o) => (o.run.cal ?? 0) < score).length };
  }
  const count = async (filter: Record<string, string>) => {
    const q = new URLSearchParams({ day: `eq.${day}`, select: "id", limit: "1", ...filter });
    const res = await fetch(`${URL_}/rest/v1/orders?${q}`, { method: "HEAD", headers: headers({ Prefer: "count=exact" }), signal: AbortSignal.timeout(5_000) });
    if (!res.ok) throw new Error(`Standing read failed: ${res.status}`);
    return Number(res.headers.get("content-range")?.split("/")[1]) || 0;
  };
  const [players, below] = await Promise.all([count({}), count({ "run->cal": `lt.${score}` })]);
  return { players, below };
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
