// The rules of a Run (see GLOSSARY.md). Pure: grading happens elsewhere; events carry the result.

export const PROMPTS = 7;
export const STOPS_AFTER = [3, 5, 7]; // Checkout Stops follow these prompt counts; the last is forced.
export const TIME_LIMIT_MS = 25_000;
export const GRACE_MS = 3_000; // network latency allowance on top of the visible timer

export type Phase = "prompt" | "stop" | "checkout" | "order" | "done";

export type Run = {
  day: string;
  phase: Phase;
  answered: number; // Rarity Prompts completed, 0..7
  openedAt: number | null; // when the current timed question was first shown
  tray: number;
  bank: number;
};

export type RunEvent =
  | { type: "open"; at: number }
  | { type: "answer"; earned: number; at: number }
  | { type: "cashout" }
  | { type: "skip" }
  | { type: "checkout"; pass: boolean; at: number }
  | { type: "ordered" };

export const newRun = (day: string): Run => ({
  day, phase: "prompt", answered: 0, openedAt: null, tray: 0, bank: 0,
});

export class RuleError extends Error {}

const expect = (run: Run, phase: Phase, e: RunEvent) => {
  if (run.phase !== phase) throw new RuleError(`"${e.type}" not allowed during "${run.phase}"`);
};

// After a prompt or a Checkout Stop: the next prompt, or the Order once all seven are done.
const next = (run: Run): Run => ({
  ...run, openedAt: null, phase: run.answered < PROMPTS ? "prompt" : "order",
});

// Unopened questions count as just opened, so a missing "open" never penalises the player.
const inTime = (run: Run, at: number) => at - (run.openedAt ?? at) <= TIME_LIMIT_MS + GRACE_MS;

export function advance(run: Run, e: RunEvent): Run {
  switch (e.type) {
    case "open":
      if (run.phase !== "prompt" && run.phase !== "checkout") throw new RuleError("nothing to open");
      return run.openedAt === null ? { ...run, openedAt: e.at } : run;

    case "answer": {
      expect(run, "prompt", e);
      const answered = run.answered + 1;
      const after = { ...run, answered, tray: run.tray + (inTime(run, e.at) ? e.earned : 0), openedAt: null };
      if (!STOPS_AFTER.includes(answered) || after.tray === 0) return next(after);
      return { ...after, phase: answered === PROMPTS ? "checkout" : "stop" };
    }

    case "cashout":
      expect(run, "stop", e);
      return { ...run, phase: "checkout" };

    case "skip":
      expect(run, "stop", e);
      return next(run);

    case "checkout":
      expect(run, "checkout", e);
      return next({ ...run, bank: run.bank + (e.pass && inTime(run, e.at) ? run.tray : 0), tray: 0 });

    case "ordered":
      expect(run, "order", e);
      return { ...run, phase: "done" };
  }
}
