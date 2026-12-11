import { currentPlayer } from "@/lib/auth";

// GET /api/me: who is signed in, their wallet and Buddy. 401 when nobody is.
export async function GET() {
  const p = await currentPlayer();
  const headers = { "Cache-Control": "no-store" };
  return p ? Response.json({ username: p.username, cash: p.cash, buddy: p.buddy, tester: p.tester }, { headers }) : Response.json({ error: "login" }, { status: 401, headers });
}
