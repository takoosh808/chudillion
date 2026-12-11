import { test } from "node:test";
import assert from "node:assert/strict";
import { rejectUnsafe } from "./guard.ts";

const req = (headers: Record<string, string>) => new Request("https://flipillion.app/api/run", { method: "POST", headers });
const json = { "content-type": "application/json", host: "flipillion.app" };

test("accepts a same-origin JSON post", () => assert.equal(rejectUnsafe(req({ ...json, origin: "https://flipillion.app" })), null));
test("rejects another site's origin", () => assert.equal(rejectUnsafe(req({ ...json, origin: "https://evil.example" }))?.status, 403));
test("rejects non-JSON", () => assert.equal(rejectUnsafe(req({ host: "flipillion.app", "content-type": "text/plain" }))?.status, 415));
test("rejects oversized bodies", () => assert.equal(rejectUnsafe(req({ ...json, "content-length": "99999" }))?.status, 413));
