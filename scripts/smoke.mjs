// Boots the compiled server from dist/ and exercises it over real HTTP.
import { spawn } from "node:child_process";

const port = process.env.PORT ?? "4310";
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["dist/index.js"], {
  env: { ...process.env, PORT: port },
  stdio: "inherit",
});

async function waitForHealthy(timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/healthz`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("server never became healthy");
}

function check(label, condition) {
  if (!condition) throw new Error(`smoke check failed: ${label}`);
  console.log(`  ok  ${label}`);
}

try {
  await waitForHealthy();
  const created = await fetch(`${base}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "https://depot.dev", slug: "smoke" }),
  });
  check("POST /links returns 201", created.status === 201);
  const hop = await fetch(`${base}/smoke`, { redirect: "manual" });
  check("GET /smoke redirects", hop.status === 302);
  check(
    "redirect target is correct",
    hop.headers.get("location") === "https://depot.dev/",
  );
  const stats = await (await fetch(`${base}/links/smoke`)).json();
  check("hit counter incremented", stats.hits === 1);
  console.log("smoke test passed");
} finally {
  server.kill("SIGTERM");
}
