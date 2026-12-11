import { test } from "node:test";
import assert from "node:assert/strict";
import { START_WEIGHT, addCosmetics, feed, titleFor } from "./buddy.ts";

test("a new Buddy starts as a Skeleton", () => {
  assert.equal(START_WEIGHT, 80);
  assert.equal(titleFor(START_WEIGHT).name, "Skeleton");
  assert.equal(titleFor(START_WEIGHT).stage, 0);
});

test("every 100 calories adds a pound", () => {
  // A burger combo (1110) and a cone (200) is 1310 calories: 13 lb.
  const b = feed({ weight: 80, fed: [] }, "2026-12-11", [1110, 200]);
  assert.equal(b.weight, 93);
  assert.deepEqual(b.fed, ["2026-12-11"]);
});

test("a Buddy can only be fed once a day", () => {
  const once = feed({ weight: 80, fed: [] }, "2026-12-11", [2600]);
  assert.equal(feed(once, "2026-12-11", [2600]), once);
  assert.equal(feed(once, "2026-12-12", [2600]).weight, 132);
});

test("titles climb with weight", () => {
  assert.equal(titleFor(99).name, "Skeleton");
  assert.equal(titleFor(100).name, "Twig");
  assert.equal(titleFor(220).name, "Chunky");
  assert.equal(titleFor(439).name, "Big Boned");
  assert.equal(titleFor(440).name, "Chud");
  assert.equal(titleFor(500).name, "Mega Unit");
  assert.equal(titleFor(5000).name, "Absolute Unit");
  assert.equal(titleFor(5000).next, null);
  assert.equal(titleFor(100).next, 130);
});

test("feeding keeps the cosmetics, and buying one puts it on", () => {
  const dressed = addCosmetics({ weight: 80, fed: [] }, [{ id: "hat-santa", kind: "hat" }, { id: "shirt-pink", kind: "shirt" }]);
  assert.deepEqual([dressed.owned, dressed.hat, dressed.shirt], [["hat-santa", "shirt-pink"], "hat-santa", "shirt-pink"]);
  const fed = feed(dressed, "2026-12-11", [300]);
  assert.equal(fed.hat, "hat-santa");
  assert.deepEqual(fed.owned, ["hat-santa", "shirt-pink"]);
  assert.equal(addCosmetics(fed, [{ id: "hat-bee", kind: "hat" }]).hat, "hat-bee");
});
