import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LinkStore, SlugTakenError } from "../src/store.ts";

function clock(start = Date.parse("2026-01-01T00:00:00Z")) {
  let now = start;
  return { now: () => new Date(now), advance: (ms: number) => (now += ms) };
}

describe("LinkStore", () => {
  it("creates links with generated slugs", () => {
    const store = new LinkStore();
    const link = store.create({ url: "https://example.com" });
    assert.equal(link.slug.length, 7);
    assert.equal(store.size, 1);
  });

  it("refuses a slug that is already taken", () => {
    const store = new LinkStore();
    store.create({ url: "https://a.example", slug: "docs" });
    assert.throws(
      () => store.create({ url: "https://b.example", slug: "docs" }),
      SlugTakenError,
    );
  });

  it("counts hits when resolving", () => {
    const store = new LinkStore();
    store.create({ url: "https://example.com", slug: "home" });
    store.resolve("home");
    store.resolve("home");
    assert.equal(store.get("home")?.hits, 2);
  });

  it("expires links after their ttl", () => {
    const c = clock();
    const store = new LinkStore(c.now);
    store.create({ url: "https://example.com", slug: "promo", ttlSeconds: 60 });
    c.advance(59_000);
    assert.equal(store.resolve("promo"), "https://example.com");
    c.advance(1_000);
    assert.equal(store.resolve("promo"), undefined);
  });

  it("lets an expired slug be reused", () => {
    const c = clock();
    const store = new LinkStore(c.now);
    store.create({ url: "https://old.example", slug: "sale", ttlSeconds: 1 });
    c.advance(5_000);
    const link = store.create({ url: "https://new.example", slug: "sale" });
    assert.equal(link.url, "https://new.example");
  });
});
