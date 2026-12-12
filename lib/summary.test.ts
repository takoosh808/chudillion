import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_PLAYERS, percentBeaten } from "./summary.ts";

test("percent beaten: share of the max score until there are enough players", () => {
  assert.equal(percentBeaten(700, { players: 3, below: 3 }, false), 50);
  assert.equal(percentBeaten(1400, { players: 0, below: 0 }, false), 100);
  assert.equal(percentBeaten(700, { players: MIN_PLAYERS, below: 6 }, false), 20);
  // the player's own order doesn't count as someone to beat
  assert.equal(percentBeaten(700, { players: MIN_PLAYERS + 1, below: MIN_PLAYERS }, true), 100);
  assert.equal(percentBeaten(700, { players: MIN_PLAYERS, below: 0 }, true), 50);
});
