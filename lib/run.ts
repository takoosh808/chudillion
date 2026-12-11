// The rules of a Run (see GLOSSARY.md). Pure: grading happens elsewhere; events carry the result.

export const PROMPTS = 7;
export const STOPS_AFTER = [3, 5, 7]; // Checkout Stops follow these prompt counts; the last is forced.
export const TIME_LIMIT_MS = 25_000;
export const GRACE_MS = 3_000; // network latency allowance on top of the visible timer
export const WRONG_GUESS_MS = 1_000;
export const KEEP_SAFE = 0.2; // share of the Bank that stays safe when the player Keeps Going

export type Phase = "prompt" | "stop" | "checkout" | "choice" | "order" | "done";

export type Entry =
  | { kind: "prompt"; earned: number; golden: boolean; answer: string | null; guesses: number }
  | { kind: "checkout"; pass: boolean; amount: number }
  | { kind: "keepGoing"; kept: number; atRisk: number };

export type Run = {
  day: string;
  phase: Phase;
  answered: number; // Rarity Prompts completed, 0..7
  openedAt: number | null; // when the current timed question was shown, pushed back by wrong guesses
  guesses: number; // guesses made on the current prompt
  tray: number;
  bank: number;
  log: Entry[];
};

export type Hit = { earned: number; golden: boolean; text: string };

export type RunEvent =
  | { type: "open"; at: number }
  | { type: "guess"; hit: Hit | null; at: number }
  | { type: "timeout"; at: number }
  | { type: "cashout" }
  | { type: "skip" }
  | { type: "checkout"; pass: boolean; at: number }
  | { type: "orderNow" }
  | { type: "keepGoing" }
  | { type: "ordered" };

export const newRun = (day: string): Run => ({
  day, phase: "prompt", answered: 0, openedAt: null, guesses: 0, tray: 0, bank: 0, log: [],
});

export class RuleError extends Error {}

const expect = (run: Run, phase: Phase, e: RunEvent) => {
  if (run.phase !== phase) throw new RuleError(`"${e.type}" not allowed during "${run.phase}"`);
};

// Unopened questions count as just opened, so a missing "open" never penalises the player.
const inTime = (run: Run, at: number) => at - (run.openedAt ?? at) <= TIME_LIMIT_MS + GRACE_MS;

// After a prompt or a Checkout Stop: the next prompt, or the Order once all seven are done.
const next = (run: Run): Run => ({
  ...run, openedAt: null, guesses: 0, phase: run.answered < PROMPTS ? "prompt" : "order",
});

// Close the current prompt, paying `hit` if there is one.
function finishPrompt(run: Run, hit: Hit | null, guesses: number): Run {
  const answered = run.answered + 1;
  const after: Run = {
    ...run,
    answered,
    tray: run.tray + (hit?.earned ?? 0),
    log: [...run.log, { kind: "prompt", earned: hit?.earned ?? 0, golden: hit?.golden ?? false, answer: hit?.text ?? null, guesses }],
  };
  if (!STOPS_AFTER.includes(answered) || after.tray === 0) return next(after);
  return { ...after, openedAt: null, guesses: 0, phase: answered === PROMPTS ? "checkout" : "stop" };
}

export function advance(run: Run, e: RunEvent): Run {
  switch (e.type) {
    case "open":
      if (run.phase !== "prompt" && run.phase !== "checkout") throw new RuleError("nothing to open");
      return run.openedAt === null ? { ...run, openedAt: e.at } : run;

    case "guess": {
      expect(run, "prompt", e);
      const guesses = run.guesses + 1;
      if (!inTime(run, e.at)) return finishPrompt(run, null, guesses);
      if (e.hit) return finishPrompt(run, e.hit, guesses);
      return { ...run, guesses, openedAt: (run.openedAt ?? e.at) - WRONG_GUESS_MS };
    }

    case "timeout":
      expect(run, "prompt", e);
      return finishPrompt(run, null, run.guesses);

    case "cashout":
      expect(run, "stop", e);
      return { ...run, phase: "checkout" };

    case "skip":
      expect(run, "stop", e);
      return next(run);

    case "checkout": {
      expect(run, "checkout", e);
      const pass = e.pass && inTime(run, e.at);
      const settled: Run = {
        ...run,
        bank: run.bank + (pass ? run.tray : 0),
        tray: 0,
        log: [...run.log, { kind: "checkout", pass, amount: run.tray }],
      };
      // A passed checkout before the last prompt lets the player choose: order now, or Keep Going.
      return pass && run.answered < PROMPTS ? { ...settled, openedAt: null, phase: "choice" } : next(settled);
    }

    case "orderNow":
      expect(run, "choice", e);
      return { ...run, phase: "order" };

    case "keepGoing": {
      expect(run, "choice", e);
      const kept = Math.floor(run.bank * KEEP_SAFE);
      const atRisk = run.bank - kept;
      return next({ ...run, bank: kept, tray: run.tray + atRisk, log: [...run.log, { kind: "keepGoing", kept, atRisk }] });
    }

    case "ordered":
      expect(run, "order", e);
      return { ...run, phase: "done" };
  }
}
