import { rejectUnsafe } from "@/lib/guard";
import { advance, RuleError, TRIVIA_AFTER, TRIVIA_PAY, TIME_LIMIT_MS, WRONG_GUESS_MS, type RunEvent, newRun } from "@/lib/run";
import { isPlayableDay, loadDay, type DayContent } from "@/lib/content";
import { treatFor } from "@/lib/menu";
import { matchAnswer } from "@/lib/match";
import { currentPlayer } from "@/lib/auth";
import { readSession, writeSession, type Session } from "@/lib/session";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// What the browser may see: never the answer lists.
function view(s: Session, content: DayContent, now: number, wallet: number) {
  const { run } = s;
  let question = null;
  if (run.phase === "prompt" || run.phase === "trivia") {
    const isPrompt = run.phase === "prompt";
    const stop = TRIVIA_AFTER.indexOf(run.answered);
    question = {
      kind: run.phase,
      number: isPrompt ? run.answered + 1 : stop + 1,
      // The text is only revealed once the question is opened, i.e. once its timer is running.
      ...(run.openedAt !== null && {
        text: isPrompt ? content.prompts[run.answered].text : content.checkouts[stop].text,
        remainingMs: Math.max(0, run.openedAt + TIME_LIMIT_MS - now),
      }),
    };
  }
  return { day: run.day, step: s.step, phase: run.phase, answered: run.answered, bank: run.phase === "done" ? 0 : run.bank, wallet, question };
}

async function load(day: string | null) {
  if (!day || !isPlayableDay(day)) return { error: json({ error: "bad_day" }, 400) };
  const content = await loadDay(day);
  if (!content) return { error: json({ error: "closed" }, 404) }; // "kitchen closed" screen
  return { content };
}

// GET /api/run?day=YYYY-MM-DD: current state; opens (starts the timer on) the current question.
// With &peek=1 it reports state without opening, so the client can play a round intro first.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const day = params.get("day");
  const peek = params.get("peek") === "1";
  const { content, error } = await load(day);
  if (error) return error;

  const player = await currentPlayer();
  if (!player) return json({ error: "login" }, 401);
  const now = Date.now();
  const saved = await readSession();
  const existing = saved?.did === player.id ? saved : null; // a run belongs to the account that started it
  // One paid Day per account: a cleared cookie can't start the Day over.
  if (!(existing && existing.run.day === day) && player.lastDay && player.lastDay >= day!) return json({ error: "played" }, 409);
  let s: Session = existing && existing.run.day === day ? existing : { v: 3, did: player.id, step: 0, run: newRun(day!) };
  if (!peek && (s.run.phase === "prompt" || s.run.phase === "trivia")) {
    s = { ...s, run: advance(s.run, { type: "open", at: now }) };
  }
  await writeSession(s);
  return json(view(s, content!, now, player.cash));
}

type Action = {
  day: string;
  step: number;
  action: "guess" | "timeout" | "trivia";
  value?: string;
};

// POST /api/run: one player action, graded on the server.
export async function POST(request: Request) {
  const unsafe = rejectUnsafe(request);
  if (unsafe) return unsafe;
  const body = (await request.json().catch(() => null)) as Action | null;
  if (!body) return json({ error: "bad_request" }, 400);

  const { content, error } = await load(body.day);
  if (error) return error;
  const player = await currentPlayer();
  if (!player) return json({ error: "login" }, 401);
  const s = await readSession();
  const now = Date.now();
  if (!s || s.did !== player.id || s.run.day !== body.day) return json({ error: "no_run" }, 409);
  // The step counter rejects double submits and stale tabs.
  if (body.step !== s.step) return json({ error: "stale", state: view(s, content!, now, player.cash) }, 409);

  const typed = String(body.value ?? "").slice(0, 80);
  const run = s.run;
  let event = { type: body.action, at: now } as RunEvent;
  let result: Record<string, unknown> = {};

  if (body.action === "guess" && run.phase === "prompt") {
    if (!typed.trim()) return json({ error: "empty" }, 400); // an empty guess shouldn't cost a second
    const prompt = content!.prompts[run.answered];
    const hit = matchAnswer(typed, prompt.answers, true);
    const treat = hit && treatFor(hit.tier, hit.text === prompt.golden);
    event = { type: "guess", hit: hit && treat && { treat: treat.id, cal: treat.cal, golden: hit.text === prompt.golden, text: hit.text }, at: now };
    result = { matched: hit?.text ?? null };
    // Rejected guesses are the content gaps (a real answer we never listed). The Vercel logs list them so they can be added.
    if (!hit) console.log(`[miss] ${run.day} P${run.answered + 1} ${JSON.stringify(typed)}`);
  } else if (body.action === "trivia" && run.phase === "trivia") {
    const q = content!.checkouts[TRIVIA_AFTER.indexOf(run.answered)];
    event = { type: "trivia", pass: !!matchAnswer(typed, q.answers), at: now };
    result = { correct: q.answers[0].text };
  }

  let after;
  try {
    after = advance(run, event);
  } catch (e) {
    if (e instanceof RuleError) return json({ error: "not_allowed", state: view(s, content!, now, player.cash) }, 409);
    throw e;
  }

  // The run applies the timer, so report what actually happened rather than what was typed.
  if (event.type === "guess") {
    const done = after.answered > run.answered;
    const entry = after.log.at(-1);
    const got = done && entry?.kind === "prompt" ? entry : null;
    result = event.hit
      ? { ...result, done, treat: got?.treat ?? null, cal: got?.cal ?? 0, late: done && !got?.treat }
      : { matched: null, done, treat: null, cal: 0, late: done, penaltyMs: done ? 0 : WRONG_GUESS_MS };
  }
  if (event.type === "trivia") {
    const entry = after.log.at(-1);
    const pass = entry?.kind === "trivia" && entry.pass;
    result = { ...result, pass, amount: pass ? TRIVIA_PAY : 0, late: event.pass && !pass };
  }

  const next: Session = { ...s, step: s.step + 1, run: after };
  await writeSession(next);
  return json({ result, state: view(next, content!, now, player.cash) });
}
