import { test } from "node:test";
import assert from "node:assert/strict";
import { newRun, advance, RuleError, TRIVIA_PAY, type Hit, type Run, type RunEvent } from "./run.ts";

const T0 = 1_000_000;
const hit = (cal: number, golden = false): Hit => ({ treat: `treat-${cal}`, cal, golden, text: `answer worth ${cal}` });

function play(run: Run, ...events: RunEvent[]): Run {
  for (const e of events) run = advance(run, e);
  return run;
}
// Open a prompt and land an accepted guess 5s later (or time out if cal is 0).
const answer = (cal: number, at = T0 + 5_000): RunEvent[] => [
  { type: "open", at: at - 5_000 },
  cal > 0 ? { type: "guess", hit: hit(cal), at } : { type: "timeout", at },
];
const trivia = (pass: boolean, at = T0 + 5_000): RunEvent[] => [{ type: "open", at: at - 5_000 }, { type: "trivia", pass, at }];

test("a rarer answer awards a bigger treat, and no cash", () => {
  const run = play(newRun("d"), ...answer(10));
  assert.deepEqual(run.log[0], { kind: "prompt", treat: "treat-10", cal: 10, golden: false, answer: "answer worth 10", guesses: 1 });
  assert.equal(run.bank, 0);
  const missed = play(newRun("d"), ...answer(0)).log[0];
  assert.ok(missed.kind === "prompt" && missed.treat === null && missed.cal === 0);
});

test("a Trivia Question always follows prompts 3, 5 and 7", () => {
  let run = play(newRun("d"), ...answer(10), ...answer(40), ...answer(0));
  assert.equal(run.phase, "trivia");
  run = play(run, ...trivia(true), ...answer(10), ...answer(10));
  assert.equal(run.phase, "trivia");
  run = play(run, ...trivia(true), ...answer(10), ...answer(10));
  assert.equal(run.phase, "trivia");
});

test("right Trivia answers pay cash; wrong ones pay nothing and cost nothing", () => {
  let run = play(newRun("d"), ...answer(80), ...answer(80), ...answer(80), ...trivia(true));
  assert.equal(run.bank, TRIVIA_PAY);
  assert.equal(run.phase, "prompt");
  run = play(run, ...answer(10), ...answer(10), ...trivia(false));
  assert.equal(run.bank, TRIVIA_PAY); // unchanged, and the treats are kept
  assert.equal(run.log.filter((e) => e.kind === "prompt" && e.cal > 0).length, 5);
});

test("a full Run goes to the Shop after the last Trivia Question, then done", () => {
  let run = newRun("d");
  for (const n of [3, 2, 2]) {
    for (let i = 0; i < n; i++) run = play(run, ...answer(40));
    run = play(run, ...trivia(true));
  }
  assert.equal(run.phase, "order");
  assert.equal(run.bank, TRIVIA_PAY * 3);
  assert.equal(play(run, { type: "ordered" }).phase, "done");
});

test("a wrong guess costs one second and the prompt stays open", () => {
  const run = play(newRun("d"), { type: "open", at: T0 }, { type: "guess", hit: null, at: T0 + 1_000 });
  assert.equal(run.phase, "prompt");
  assert.equal(run.answered, 0);
  assert.equal(run.openedAt, T0 - 1_000);
});

test("an accepted guess after wrong ones still awards the full treat", () => {
  const run = play(newRun("d"), { type: "open", at: T0 }, { type: "guess", hit: null, at: T0 + 1_000 }, { type: "guess", hit: hit(130), at: T0 + 3_000 });
  assert.equal(run.log[0].kind === "prompt" && run.log[0].cal, 130);
  assert.equal(run.log[0].kind === "prompt" && run.log[0].guesses, 2);
});

test("wrong-guess penalties can run the clock out: a later accepted guess earns nothing", () => {
  let run = play(newRun("d"), { type: "open", at: T0 });
  for (let i = 0; i < 10; i++) run = advance(run, { type: "guess", hit: null, at: T0 + 15_000 });
  run = advance(run, { type: "guess", hit: hit(170), at: T0 + 19_000 });
  assert.equal(run.answered, 1);
  assert.equal(run.log[0].kind === "prompt" && run.log[0].cal, 0);
});

test("a late Trivia answer counts as wrong", () => {
  const run = play(newRun("d"), ...answer(10), ...answer(10), ...answer(10), { type: "open", at: T0 }, { type: "trivia", pass: true, at: T0 + 40_000 });
  assert.equal(run.bank, 0);
});

test("reopening a question does not restart its timer", () => {
  const run = play(newRun("d"), { type: "open", at: T0 }, { type: "open", at: T0 + 9_000 });
  assert.equal(run.openedAt, T0);
});

test("events out of phase are rejected", () => {
  assert.throws(() => advance(newRun("d"), { type: "trivia", pass: true, at: T0 }), RuleError);
  assert.throws(() => advance(newRun("d"), { type: "ordered" }), RuleError);
});
