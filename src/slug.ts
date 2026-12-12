import { randomInt } from "node:crypto";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no 0/o, 1/l
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/;
const RESERVED = new Set(["links", "healthz", "api", "admin"]);

export function generateSlug(length = 7): string {
  let slug = "";
  for (let i = 0; i < length; i++) {
    slug += ALPHABET[randomInt(ALPHABET.length)];
  }
  return slug;
}

export type SlugCheck = { ok: true } | { ok: false; reason: string };

export function checkCustomSlug(slug: string): SlugCheck {
  if (!SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      reason:
        "slug must be 3-32 chars of lowercase letters, digits or dashes, and cannot start or end with a dash",
    };
  }
  if (RESERVED.has(slug)) {
    return { ok: false, reason: `"${slug}" is reserved` };
  }
  return { ok: true };
}
