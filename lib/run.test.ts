import { test } from "node:test";
import assert from "node:assert/strict";
import { newRun, advance, type Run, type RunEvent } from "./run.ts";

const T0 = 1_000_000;

// Drives a run through events, opening each timed question just before it is answered.
function play(run: Run, ...events: RunEvent[]): Run {
  for (const e of events) run = advance(run, e);
  return run;
}
const answer = (earned: number, at = T0 + 5_000): RunEvent[] => [
  { type: "open", at: at - 5_000 },
  { type: "answer", earned, at },
];
const checkout = (pass: boolean, at = T0 + 5_000): RunEvent[] => [
  { type: "open", at: at - 5_000 },
  { type: "checkout", pass, at },
];

test("answering the first three prompts fills the Tray and reaches the first Checkout Stop", () => {
  const run = play(newRun("2026-12-11"), ...answer(3), ...answer(1), ...answer(10));
  assert.equal(run.tray, 14);
  assert.equal(run.bank, 0);
  assert.equal(run.phase, "stop");
});

test("a failed final checkout loses only the Tray; money banked earlier is kept", () => {
  const run = play(
    newRun("2026-12-11"),
    ...answer(3), ...answer(1), ...answer(10),
    { type: "cashout" }, ...checkout(true), // stop 3: bank 14
    ...answer(5), ...answer(2),
    { type: "skip" }, // stop 5: keep going with tray 7
    ...answer(4), ...answer(4),
    ...checkout(false), // stop 7 is forced: tray 15 lost
  );
  assert.equal(run.bank, 14);
  assert.equal(run.tray, 0);
  assert.equal(run.phase, "order");
});

test("an answer past the time limit (plus grace) earns nothing", () => {
  const onTime = play(newRun("d"), { type: "open", at: T0 }, { type: "answer", earned: 5, at: T0 + 27_000 });
  const late = play(newRun("d"), { type: "open", at: T0 }, { type: "answer", earned: 5, at: T0 + 28_001 });
  assert.equal(onTime.tray, 5);
  assert.equal(late.tray, 0);
});

test("reopening a question does not restart its timer", () => {
  const run = play(
    newRun("d"),
    { type: "open", at: T0 },
    { type: "open", at: T0 + 20_000 }, // page reload
    { type: "answer", earned: 5, at: T0 + 30_000 },
  );
  assert.equal(run.tray, 0);
});

test("a late checkout answer counts as a fail", () => {
  const run = play(
    newRun("d"), ...answer(3), ...answer(3), ...answer(3), { type: "cashout" },
    { type: "open", at: T0 }, { type: "checkout", pass: true, at: T0 + 60_000 },
  );
  assert.equal(run.bank, 0);
});

test("a Checkout Stop with an empty Tray is passed by automatically", () => {
  const atStop3 = play(newRun("d"), ...answer(0), ...answer(0), ...answer(0));
  assert.equal(atStop3.phase, "prompt");
  let run = atStop3;
  for (let i = 0; i < 4; i++) run = play(run, ...answer(0));
  assert.equal(run.phase, "order");
});

test("the final Checkout Stop cannot be skipped", () => {
  let run = newRun("2026-12-11");
  for (let i = 0; i < 7; i++) {
    run = play(run, ...answer(1));
    if (run.phase === "stop") run = advance(run, { type: "skip" });
  }
  assert.equal(run.phase, "checkout");
  assert.throws(() => advance(run, { type: "skip" }));
});
