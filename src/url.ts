export type UrlCheck =
  { ok: true; url: string } | { ok: false; reason: string };

const BLOCKED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

export function normalizeTarget(input: unknown): UrlCheck {
  if (typeof input !== "string" || input.trim() === "") {
    return { ok: false, reason: "url is required" };
  }
  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    return { ok: false, reason: "url is not valid" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "only http and https urls can be shortened" };
  }
  if (BLOCKED_HOSTS.has(parsed.hostname)) {
    return { ok: false, reason: "local addresses cannot be shortened" };
  }
  parsed.hash = "";
  return { ok: true, url: parsed.toString() };
}
