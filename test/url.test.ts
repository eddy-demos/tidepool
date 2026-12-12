import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeTarget } from "../src/url.ts";

describe("normalizeTarget", () => {
  it("accepts https urls and strips the fragment", () => {
    assert.deepEqual(
      normalizeTarget(" https://example.com/docs?page=2#intro "),
      {
        ok: true,
        url: "https://example.com/docs?page=2",
      },
    );
  });

  it("rejects missing or malformed input", () => {
    assert.equal(normalizeTarget(undefined).ok, false);
    assert.equal(normalizeTarget("").ok, false);
    assert.equal(normalizeTarget("not a url").ok, false);
  });

  it("rejects non-web protocols", () => {
    assert.equal(normalizeTarget("ftp://example.com").ok, false);
    assert.equal(normalizeTarget("javascript:alert(1)").ok, false);
  });

  it("rejects local addresses", () => {
    assert.equal(normalizeTarget("http://localhost:3000").ok, false);
    assert.equal(normalizeTarget("http://127.0.0.1/admin").ok, false);
  });
});
