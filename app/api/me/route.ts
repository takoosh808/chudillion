import { currentPlayer } from "@/lib/auth";

// GET /api/me: who is playing (account or guest), their wallet and Buddy.
export async function GET() {
  const p = await currentPlayer();
  const headers = { "Cache-Control": "no-store" };
  return Response.json({ username: p.username, cash: p.cash, buddy: p.buddy, tester: p.tester, guest: p.guest }, { headers });
}
