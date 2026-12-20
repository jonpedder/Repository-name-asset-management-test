import test from "node:test";
import assert from "node:assert/strict";
import { recordLoadMarker } from "../src/teams-lifecycle-diagnostic.js";

test("the test diagnostic stores only its load counter and detects a later load", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  assert.equal(recordLoadMarker(() => storage), "1");
  assert.equal(recordLoadMarker(() => storage), "2");
  assert.deepEqual([...values.values()], ["2"]);
  assert.equal(values.size, 1);
});

test("the diagnostic reports unavailable or invalid storage without recording credentials", () => {
  assert.equal(recordLoadMarker(() => { throw new Error("storage blocked"); }), "unavailable");
  assert.equal(recordLoadMarker(() => ({
    getItem: () => "not a counter",
    setItem: () => assert.fail("invalid marker must not be overwritten")
  })), "invalid");
  assert.equal(recordLoadMarker(() => ({
    getItem: () => null,
    setItem: () => { throw new Error("write blocked"); }
  })), "unavailable");
});
