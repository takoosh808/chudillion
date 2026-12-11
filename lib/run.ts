// The rules of a Run (see GLOSSARY.md). Pure: grading happens elsewhere; events carry the result.

export const PROMPTS = 7;
export const TRIVIA_AFTER = [3, 5, 7]; // a Trivia Question follows these prompt counts
export const TRIVIA_PAY = 5; // dollars for a right Trivia answer
export const TIME_LIMIT_MS = 25_000;
export const GRACE_MS = 3_000; // network latency allowance on top of the visible timer
export const WRONG_GUESS_MS = 1_000;

export type Phase = "prompt" | "trivia" | "order" | "done";

export type Entry =
  | { kind: "prompt"; treat: string | null; cal: number; golden: boolean; answer: string | null; guesses: number }
  | { kind: "trivia"; pass: boolean; amount: number };

export type Run = {
  day: string;
  phase: Phase;
  answered: number; // Rarity Prompts completed, 0..7
  openedAt: number | null; // when the current timed question was shown, pushed back by wrong guesses
  guesses: number; // guesses made on the current prompt
  bank: number; // cash from Trivia, spent at the end
  log: Entry[];
};

export type Hit = { treat: string; cal: number; golden: boolean; text: string };

export type RunEvent =
  | { type: "open"; at: number }
  | { type: "guess"; hit: Hit | null; at: number }
  | { type: "timeout"; at: number }
  | { type: "trivia"; pass: boolean; at: number }
  | { type: "ordered" };

export const newRun = (day: string): Run => ({ day, phase: "prompt", answered: 0, openedAt: null, guesses: 0, bank: 0, log: [] });

export class RuleError extends Error {}

const expect = (run: Run, phase: Phase, e: RunEvent) => {
  if (run.phase !== phase) throw new RuleError(`"${e.type}" not allowed during "${run.phase}"`);
};

// Unopened questions count as just opened, so a missing "open" never penalises the player.
const inTime = (run: Run, at: number) => at - (run.openedAt ?? at) <= TIME_LIMIT_MS + GRACE_MS;

// After a prompt or a Trivia Question: the next prompt, or the Shop once all seven are done.
const next = (run: Run): Run => ({ ...run, openedAt: null, guesses: 0, phase: run.answered < PROMPTS ? "prompt" : "order" });

// Close the current prompt, awarding the hit's treat if there is one.
function finishPrompt(run: Run, hit: Hit | null, guesses: number): Run {
  const answered = run.answered + 1;
  const after: Run = {
    ...run,
    answered,
    log: [...run.log, { kind: "prompt", treat: hit?.treat ?? null, cal: hit?.cal ?? 0, golden: hit?.golden ?? false, answer: hit?.text ?? null, guesses }],
  };
  return TRIVIA_AFTER.includes(answered) ? { ...after, openedAt: null, guesses: 0, phase: "trivia" } : next(after);
}

export function advance(run: Run, e: RunEvent): Run {
  switch (e.type) {
    case "open":
      if (run.phase !== "prompt" && run.phase !== "trivia") throw new RuleError("nothing to open");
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

    case "trivia": {
      expect(run, "trivia", e);
      const pass = e.pass && inTime(run, e.at);
      return next({ ...run, bank: run.bank + (pass ? TRIVIA_PAY : 0), log: [...run.log, { kind: "trivia", pass, amount: pass ? TRIVIA_PAY : 0 }] });
    }

    case "ordered":
      expect(run, "order", e);
      return { ...run, phase: "done" };
  }
}
