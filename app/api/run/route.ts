import { advance, RuleError, STOPS_AFTER, TIME_LIMIT_MS, WRONG_GUESS_MS, type RunEvent, newRun } from "@/lib/run";
import { isPlayableDay, loadDay, tierName, valueOf, type DayContent } from "@/lib/content";
import { matchAnswer } from "@/lib/match";
import { newDeviceId, readSession, writeSession, type Session } from "@/lib/session";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// What the browser may see: never the answer lists.
function view(s: Session, content: DayContent, now: number) {
  const { run } = s;
  let question = null;
  if (run.phase === "prompt" || run.phase === "checkout") {
    const isPrompt = run.phase === "prompt";
    const stop = STOPS_AFTER.indexOf(run.answered);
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
  return { day: run.day, step: s.step, phase: run.phase, answered: run.answered, tray: run.tray, bank: run.bank, question };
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

  const now = Date.now();
  const existing = await readSession();
  let s: Session =
    existing && existing.run.day === day
      ? existing
      : { v: 2, did: existing?.did ?? newDeviceId(), step: 0, run: newRun(day!) };
  if (!peek && (s.run.phase === "prompt" || s.run.phase === "checkout")) {
    s = { ...s, run: advance(s.run, { type: "open", at: now }) };
  }
  await writeSession(s);
  return json(view(s, content!, now));
}

type Action = {
  day: string;
  step: number;
  action: "guess" | "timeout" | "cashout" | "skip" | "checkout" | "orderNow" | "keepGoing";
  value?: string;
};

// POST /api/run: one player action, graded on the server.
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "json_only" }, 415);
  const body = (await request.json().catch(() => null)) as Action | null;
  if (!body) return json({ error: "bad_request" }, 400);

  const { content, error } = await load(body.day);
  if (error) return error;
  const s = await readSession();
  const now = Date.now();
  if (!s || s.run.day !== body.day) return json({ error: "no_run" }, 409);
  // The step counter rejects double submits and stale tabs.
  if (body.step !== s.step) return json({ error: "stale", state: view(s, content!, now) }, 409);

  const typed = String(body.value ?? "").slice(0, 80);
  const run = s.run;
  let event = { type: body.action, at: now } as RunEvent;
  let result: Record<string, unknown> = {};

  if (body.action === "guess" && run.phase === "prompt") {
    if (!typed.trim()) return json({ error: "empty" }, 400); // an empty guess shouldn't cost a second
    const prompt = content!.prompts[run.answered];
    const hit = matchAnswer(typed, prompt.answers);
    event = { type: "guess", hit: hit && { earned: valueOf(prompt, hit), golden: hit.text === prompt.golden, text: hit.text }, at: now };
    result = { matched: hit?.text ?? null, tier: hit ? tierName(prompt, hit) : null };
  } else if (body.action === "checkout" && run.phase === "checkout") {
    const q = content!.checkouts[STOPS_AFTER.indexOf(run.answered)];
    const right = !!matchAnswer(typed, q.answers);
    event = { type: "checkout", pass: right, at: now };
    result = { correct: q.answers[0].text, amount: run.tray, right };
  }

  let after;
  try {
    after = advance(run, event);
  } catch (e) {
    if (e instanceof RuleError) return json({ error: "not_allowed", state: view(s, content!, now) }, 409);
    throw e;
  }

  // The run applies the timer, so report what actually happened rather than what was typed.
  if (event.type === "guess") {
    const done = after.answered > run.answered;
    const earned = done ? (after.log.at(-1) as { earned: number }).earned : 0;
    result = event.hit
      ? { ...result, done, earned, late: done && earned === 0 }
      : { matched: null, done, earned: 0, late: done, penaltyMs: done ? 0 : WRONG_GUESS_MS };
  }
  if (event.type === "checkout") {
    result.pass = after.bank > run.bank;
    result.late = result.right && !result.pass;
    delete result.right;
  }
  if (event.type === "keepGoing") {
    const last = after.log.at(-1) as { kept: number; atRisk: number };
    result = { kept: last.kept, atRisk: last.atRisk };
  }

  const next: Session = { ...s, step: s.step + 1, run: after };
  await writeSession(next);
  return json({ result, state: view(next, content!, now) });
}
