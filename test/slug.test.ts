import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkCustomSlug, generateSlug } from "../src/slug.ts";

describe("generateSlug", () => {
  it("uses the requested length", () => {
    assert.equal(generateSlug().length, 7);
    assert.equal(generateSlug(12).length, 12);
  });

  it("avoids look-alike characters", () => {
    for (let i = 0; i < 200; i++) {
      assert.doesNotMatch(generateSlug(), /[01lo]/);
    }
  });
});

describe("checkCustomSlug", () => {
  it("accepts simple slugs", () => {
    assert.deepEqual(checkCustomSlug("launch-2026"), { ok: true });
  });

  for (const bad of [
    "ab",
    "-start",
    "end-",
    "Upper",
    "has space",
    "x".repeat(33),
  ]) {
    it(`rejects ${JSON.stringify(bad)}`, () => {
      assert.equal(checkCustomSlug(bad).ok, false);
    });
  }

  it("rejects reserved words", () => {
    const result = checkCustomSlug("healthz");
    assert.equal(result.ok, false);
  });
});
