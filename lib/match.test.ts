import { test } from "node:test";
import assert from "node:assert/strict";
import { matchAnswer } from "./match.ts";

const answers = [
  { text: "Big Mac" },
  { text: "Filet-O-Fish", aliases: ["fish filet", "filet o fish"] },
  { text: "Fries" },
];

test("matches an accepted answer regardless of case, spacing and punctuation", () => {
  assert.equal(matchAnswer("  big mac!! ", answers)?.text, "Big Mac");
  assert.equal(matchAnswer("FILET O FISH", answers)?.text, "Filet-O-Fish");
});

test("forgives one typo in answers of 5+ characters, none in shorter ones", () => {
  assert.equal(matchAnswer("big mak", answers)?.text, "Big Mac");
  assert.equal(matchAnswer("bg mac", answers)?.text, "Big Mac");
  assert.equal(matchAnswer("frise", answers), null); // transposition = 2 edits
  assert.equal(matchAnswer("frie", answers)?.text, "Fries");
  assert.equal(matchAnswer("bog mcc", answers), null);
  assert.equal(matchAnswer("fry", [{ text: "Fri" }]), null);
});

test("rejects empty and unrelated answers", () => {
  assert.equal(matchAnswer("   ", answers), null);
  assert.equal(matchAnswer("whopper", answers), null);
});

test("a trailing product word doesn't make a right answer wrong", () => {
  const flavors = [{ text: "Enchanted Oreo" }, { text: "Mint Oreo" }];
  assert.equal(matchAnswer("enchanted oreo blizzard", flavors)?.text, "Enchanted Oreo");
  assert.equal(matchAnswer("Mint Oreo Blizzard", flavors)?.text, "Mint Oreo");
  assert.equal(matchAnswer("blizzard", flavors), null);
});
