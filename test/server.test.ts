import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/server.ts";

const server = createApp();
let base = "";

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => new Promise<void>((resolve) => server.close(() => resolve())));

function post(body: unknown) {
  return fetch(`${base}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("HTTP API", () => {
  it("reports health", async () => {
    const res = await fetch(`${base}/healthz`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, "ok");
  });

  it("shortens a url and redirects to it", async () => {
    const created = await post({
      url: "https://depot.dev/docs",
      slug: "depot-docs",
    });
    assert.equal(created.status, 201);
    const body = await created.json();
    assert.match(body.shortUrl, /\/depot-docs$/);

    const res = await fetch(`${base}/depot-docs`, { redirect: "manual" });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), "https://depot.dev/docs");

    const stats = await (await fetch(`${base}/links/depot-docs`)).json();
    assert.equal(stats.hits, 1);
  });

  it("returns 409 for a taken slug", async () => {
    await post({ url: "https://example.com", slug: "taken" });
    const res = await post({ url: "https://example.org", slug: "taken" });
    assert.equal(res.status, 409);
  });

  it("validates input", async () => {
    assert.equal((await post({ url: "ftp://example.com" })).status, 422);
    assert.equal(
      (await post({ url: "https://example.com", slug: "Bad Slug" })).status,
      422,
    );
    assert.equal(
      (await post({ url: "https://example.com", ttlSeconds: -5 })).status,
      422,
    );
  });

  it("rejects malformed JSON", async () => {
    const res = await fetch(`${base}/links`, { method: "POST", body: "{nope" });
    assert.equal(res.status, 400);
  });

  it("404s unknown slugs", async () => {
    assert.equal((await fetch(`${base}/does-not-exist`)).status, 404);
  });
});
