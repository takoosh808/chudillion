import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_SHOW_MS, eatPlan, eatStyle } from "./eating.ts";
import { readFileSync } from "node:fs";

const menu: { name: string; sprite: string }[] = JSON.parse(readFileSync(new URL("../content/menu.json", import.meta.url), "utf8"));
const treatSprites = ["salad", "cookie", "nuggets", "fries", "burger", "bigburger"]; // see TREATS in menu.ts

test("different foods are eaten differently", () => {
  assert.equal(eatStyle("shake").verb, "Slurp");
  assert.equal(eatStyle("sundae").verb, "Lick");
  assert.equal(eatStyle("fries").verb, "Munch");
  assert.equal(eatStyle("burger").verb, "Chomp");
  assert.equal(eatStyle("box").verb, "Devour");
  assert.equal(eatStyle("never-heard-of-it").kind, "big"); // unknown sprites still get eaten
});

test("every menu item and treat has a sensible eating style", () => {
  for (const sprite of [...menu.map((m) => m.sprite), ...treatSprites]) {
    const e = eatStyle(sprite);
    assert.ok(e.bites >= 1 && e.ms > 0, sprite);
  }
});

test("a huge order is sped up so the show stays under the cap", () => {
  const plan = eatPlan(Array(20).fill("box"));
  const total = plan.reduce((sum, e) => sum + e.ms, 0);
  assert.ok(total <= MAX_SHOW_MS + 20, `total ${total}`);
  assert.equal(eatPlan(["fries"])[0].ms, 700); // small orders are not touched
});
