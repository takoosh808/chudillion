import { test } from "node:test";
import assert from "node:assert/strict";
import { SIZE, drawBuddy } from "./buddy-art.ts";

test("every stage draws inside the canvas, with eyes, and chomping changes the face", () => {
  for (let stage = 0; stage < 10; stage++) {
    const cells = drawBuddy(stage, false);
    assert.ok(cells.every((c) => c.x >= 0 && c.y >= 0 && c.x < SIZE && c.y < SIZE), `stage ${stage} out of bounds`);
    assert.ok(cells.some((c) => c.eye));
    assert.notDeepEqual(cells, drawBuddy(stage, true));
  }
});

test("the Buddy gets wider as it gets heavier", () => {
  const width = (s: number) => { const xs = drawBuddy(s, false).map((c) => c.x); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(width(9) > width(5) && width(5) > width(0));
});

test("every cosmetic changes the picture", async () => {
  const { COSMETICS } = await import("./cosmetics.ts");
  const plain = JSON.stringify(drawBuddy(3, false));
  for (const c of COSMETICS) assert.notEqual(JSON.stringify(drawBuddy(3, false, { [c.kind]: c.id })), plain, c.id);
  // and they stay on the canvas at every size
  for (const c of COSMETICS) for (let s = 0; s < 10; s++) assert.ok(drawBuddy(s, false, { [c.kind]: c.id }).every((p) => p.x >= 0 && p.y >= 0 && p.x < SIZE && p.y < SIZE));
});
