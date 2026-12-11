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

test("spacing, plurals, 'the' and word order don't make a right answer wrong", () => {
  const a = [{ text: "Wendy's" }, { text: "Oreo Brownie Earthquake" }, { text: "The Fry Scoop" }, { text: "Choco Dipped Strawberry" }];
  assert.equal(matchAnswer("wendys", a)?.text, "Wendy's");
  assert.equal(matchAnswer("Oreo Brownie Earthquakes", a)?.text, "Oreo Brownie Earthquake");
  assert.equal(matchAnswer("fry scoop", a)?.text, "The Fry Scoop");
  assert.equal(matchAnswer("strawberry choco dipped", a)?.text, "Choco Dipped Strawberry");
  assert.equal(matchAnswer("oreobrownieearthquake", a)?.text, "Oreo Brownie Earthquake");
});

test("a chain name in front of the item is ignored", () => {
  const a = [{ text: "Oreo Brownie Earthquake" }, { text: "Baconator" }];
  assert.equal(matchAnswer("DQ Oreo Brownie Earthquake Blizzard", a)?.text, "Oreo Brownie Earthquake");
  assert.equal(matchAnswer("Wendy's Baconator", a)?.text, "Baconator");
  assert.equal(matchAnswer("Dairy Queen", a), null);
});

test("long names forgive two typos, short ones stay strict", () => {
  const a = [{ text: "Royal New York Cheesecake" }, { text: "Heath" }];
  assert.equal(matchAnswer("royal new yark cheescake", a)?.text, "Royal New York Cheesecake");
  assert.equal(matchAnswer("haeth", a), null);
});

test("partial names count in guesses only when they point at exactly one answer", () => {
  const a = [{ text: "Wisconsin Cheese Curds" }, { text: "Original Chicken Sandwich" }, { text: "Spicy Chicken Sandwich" }, { text: "Mocha Brownie Mudslide" }, { text: "Oreo Mocha Fudge" }, { text: "Papua New Guinea" }, { text: "Equatorial Guinea" }];
  assert.equal(matchAnswer("cheese curds", a, true)?.text, "Wisconsin Cheese Curds");
  assert.equal(matchAnswer("mudslide", a, true)?.text, "Mocha Brownie Mudslide");
  assert.equal(matchAnswer("cheese curds", a), null); // trivia stays strict
  assert.equal(matchAnswer("chicken sandwich", a, true), null); // generic and ambiguous
  assert.equal(matchAnswer("mocha", a, true), null); // two answers
  assert.equal(matchAnswer("guinea", a, true), null); // two answers
  assert.equal(matchAnswer("burger", [{ text: "Burger King" }], true), null); // generic word alone
});

test("a trailing 'sandwich' or 'burger' doesn't make a right answer wrong", () => {
  const a = [{ text: "Royal Crispy Chicken" }, { text: "Whopper" }];
  assert.equal(matchAnswer("Royal Crispy Chicken Sandwich", a)?.text, "Royal Crispy Chicken");
  assert.equal(matchAnswer("whopper burger", a)?.text, "Whopper");
});

test("a filler word alone never counts as a partial match", () => {
  const flavors = [{ text: "Enchanted Oreo", aliases: ["Enchanted Oreo Blizzard"] }, { text: "Mint Oreo" }];
  assert.equal(matchAnswer("blizzard", flavors, true), null);
  assert.equal(matchAnswer("dq", flavors, true), null);
});
