import { test } from "node:test";
import assert from "node:assert/strict";
import { newRun, advance, type Run, type RunEvent } from "./run.ts";

const T0 = 1_000_000;

function play(run: Run, ...events: RunEvent[]): Run {
  for (const e of events) run = advance(run, e);
  return run;
}
// Open a prompt and land an accepted guess worth `earned` 5s later.
const answer = (earned: number, at = T0 + 5_000): RunEvent[] => [
  { type: "open", at: at - 5_000 },
  earned > 0
    ? { type: "guess", hit: { earned, golden: earned === 10, text: `answer worth ${earned}` }, at }
    : { type: "timeout", at },
];
const checkout = (pass: boolean, at = T0 + 5_000): RunEvent[] => [
  { type: "open", at: at - 5_000 },
  { type: "checkout", pass, at },
];

test("answering the first three prompts fills the Tray and reaches the first Checkout Stop", () => {
  const run = play(newRun("d"), ...answer(3), ...answer(1), ...answer(10));
  assert.equal(run.tray, 14);
  assert.equal(run.bank, 0);
  assert.equal(run.phase, "stop");
});

test("a wrong guess costs one second and the prompt stays open", () => {
  const run = play(newRun("d"), { type: "open", at: T0 }, { type: "guess", hit: null, at: T0 + 1_000 });
  assert.equal(run.phase, "prompt");
  assert.equal(run.answered, 0);
  assert.equal(run.openedAt, T0 - 1_000); // deadline moved 1s earlier
});

test("an accepted guess after wrong ones still pays its full tier", () => {
  const run = play(
    newRun("d"),
    { type: "open", at: T0 },
    { type: "guess", hit: null, at: T0 + 1_000 },
    { type: "guess", hit: null, at: T0 + 2_000 },
    { type: "guess", hit: { earned: 4, golden: false, text: "McRib" }, at: T0 + 3_000 },
  );
  assert.equal(run.tray, 4);
  assert.equal(run.answered, 1);
  assert.deepEqual(run.log[0], { kind: "prompt", earned: 4, golden: false, answer: "McRib", guesses: 3 });
});

test("wrong-guess penalties can run the clock out: a later accepted guess earns nothing", () => {
  let run = play(newRun("d"), { type: "open", at: T0 });
  for (let i = 0; i < 10; i++) run = advance(run, { type: "guess", hit: null, at: T0 + 15_000 });
  // 10 penalties: deadline is now T0 + 15s (+3s grace); 19s is too late
  run = advance(run, { type: "guess", hit: { earned: 5, golden: false, text: "x" }, at: T0 + 19_000 });
  assert.equal(run.tray, 0);
  assert.equal(run.answered, 1);
});

test("timing out ends the prompt with nothing", () => {
  const run = play(newRun("d"), { type: "open", at: T0 }, { type: "timeout", at: T0 + 25_000 });
  assert.equal(run.answered, 1);
  assert.equal(run.tray, 0);
});

test("passing checkout at stop 3 offers a choice; ordering now keeps the whole Bank", () => {
  const atChoice = play(newRun("d"), ...answer(5), ...answer(5), ...answer(5), { type: "cashout" }, ...checkout(true));
  assert.equal(atChoice.phase, "choice");
  assert.equal(atChoice.bank, 15);
  const ordered = advance(atChoice, { type: "orderNow" });
  assert.equal(ordered.phase, "order");
  assert.equal(ordered.bank, 15);
});

test("keeping going after a checkout leaves 20% safe and puts 80% back on the Tray", () => {
  const run = play(
    newRun("d"), ...answer(5), ...answer(5), ...answer(5), { type: "cashout" }, ...checkout(true),
    { type: "keepGoing" },
  );
  assert.equal(run.phase, "prompt");
  assert.equal(run.bank, 3);
  assert.equal(run.tray, 12);
});

test("the user's example: bank at stop 3, keep going, fail the final checkout", () => {
  const run = play(
    newRun("d"),
    ...answer(5), ...answer(5), ...answer(10),
    { type: "cashout" }, ...checkout(true), // bank 20
    { type: "keepGoing" }, // bank 4 safe, tray 16
    ...answer(2), ...answer(2),
    { type: "skip" }, // stop 5: tray 20
    ...answer(1), ...answer(1),
    ...checkout(false), // stop 7 forced: tray 22 lost
  );
  assert.equal(run.bank, 4);
  assert.equal(run.tray, 0);
  assert.equal(run.phase, "order");
});

test("a failed checkout at stop 3 empties the Tray and play continues", () => {
  const run = play(newRun("d"), ...answer(3), ...answer(3), ...answer(3), { type: "cashout" }, ...checkout(false));
  assert.equal(run.tray, 0);
  assert.equal(run.phase, "prompt");
});

test("passing the final checkout goes straight to ordering", () => {
  let run = newRun("d");
  for (let i = 0; i < 7; i++) {
    run = play(run, ...answer(1));
    if (run.phase === "stop") run = advance(run, { type: "skip" });
  }
  run = play(run, ...checkout(true));
  assert.equal(run.phase, "order");
  assert.equal(run.bank, 7);
});

test("a late checkout answer counts as a fail", () => {
  const run = play(
    newRun("d"), ...answer(3), ...answer(3), ...answer(3), { type: "cashout" },
    { type: "open", at: T0 }, { type: "checkout", pass: true, at: T0 + 60_000 },
  );
  assert.equal(run.bank, 0);
});

test("reopening a question does not restart its timer", () => {
  const run = play(
    newRun("d"),
    { type: "open", at: T0 },
    { type: "open", at: T0 + 20_000 },
    { type: "guess", hit: { earned: 5, golden: false, text: "x" }, at: T0 + 30_000 },
  );
  assert.equal(run.tray, 0);
});

test("a Checkout Stop with an empty Tray is passed by automatically", () => {
  let run = play(newRun("d"), ...answer(0), ...answer(0), ...answer(0));
  assert.equal(run.phase, "prompt");
  for (let i = 0; i < 4; i++) run = play(run, ...answer(0));
  assert.equal(run.phase, "order");
});

test("the final Checkout Stop cannot be skipped", () => {
  let run = newRun("d");
  for (let i = 0; i < 7; i++) {
    run = play(run, ...answer(1));
    if (run.phase === "stop") run = advance(run, { type: "skip" });
  }
  assert.equal(run.phase, "checkout");
  assert.throws(() => advance(run, { type: "skip" }));
});
