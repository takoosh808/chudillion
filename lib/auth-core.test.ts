import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanUsername, hashPassword, validPassword, verifyPassword } from "./auth-core.ts";

test("a password verifies only against its own hash", async () => {
  const stored = await hashPassword("correct horse battery");
  assert.equal(await verifyPassword("correct horse battery", stored), true);
  assert.equal(await verifyPassword("correct horse batterz", stored), false);
  assert.equal(await verifyPassword("anything", null), false);
});

test("two hashes of one password differ (salted)", async () => {
  const [a, b] = await Promise.all([hashPassword("same password"), hashPassword("same password")]);
  assert.notEqual(a.hash, b.hash);
});

test("usernames: shape and rudeness", () => {
  assert.equal(cleanUsername(" FryGuy_1 "), "FryGuy_1");
  for (const bad of ["ab", "has space", "waytoolongusername1", "no!bang", "", null, "sh1t_head"]) assert.equal(cleanUsername(bad), null, String(bad));
});

test("password length bounds", () => {
  assert.equal(validPassword("1234567"), false);
  assert.equal(validPassword("12345678"), true);
  assert.equal(validPassword("x".repeat(129)), false);
  assert.equal(validPassword(12345678), false);
});
