import { test } from "node:test";
import assert from "node:assert/strict";
import { PAL, SIZE, SKINS, cosmeticCells, drawBuddy } from "./buddy-art.ts";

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

test("the catalogue: unique, fully drawn, and small enough to fit a guest's cookie", async () => {
  const { COSMETICS } = await import("./cosmetics.ts");
  assert.equal(COSMETICS.length, 112);
  for (const key of ["id", "name"] as const) assert.equal(new Set(COSMETICS.map((c) => c[key])).size, COSMETICS.length, key);
  const icons = COSMETICS.map((c) => cosmeticCells(c.id));
  for (const [i, cells] of icons.entries()) assert.ok(cells.length > 0 && cells.every((p) => PAL[p.c]), COSMETICS[i].id);
  assert.equal(new Set(icons.map((c) => JSON.stringify(c))).size, icons.length, "two items look the same");
  // Guests keep everything they own in one cookie (lib/auth.ts), and browsers drop cookies over 4096 bytes.
  const fed = Array.from({ length: 60 }, () => "2026-12-12");
  const worst = { g: 1, id: "0".repeat(36), cash: 99999, lastDay: "2026-12-12", buddy: { weight: 99999, fed, owned: COSMETICS.map((c) => c.id), hat: "hat-headphones2", shirt: "shirt-stripes-forest", gender: "girl", skin: "brown" } };
  assert.ok(Buffer.from(JSON.stringify(worst)).toString("base64url").length + 60 < 4096);
});

test("gender and skin colour change the Buddy, at every size", () => {
  for (let stage = 0; stage < 10; stage++) {
    const girl = drawBuddy(stage, false, { gender: "girl" });
    assert.notDeepEqual(girl, drawBuddy(stage, false), `stage ${stage}`);
    assert.ok(girl.every((p) => p.x >= 0 && p.y >= 0 && p.x < SIZE && p.y < SIZE && PAL[p.c]));
  }
  const looks = Object.keys(SKINS).map((skin) => JSON.stringify(drawBuddy(3, false, { skin })));
  assert.equal(new Set(looks).size, looks.length);
});
