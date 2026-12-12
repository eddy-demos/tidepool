import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { checkCustomSlug } from "./slug.ts";
import { LinkStore, SlugTakenError, type Link } from "./store.ts";
import { normalizeTarget } from "./url.ts";

const MAX_BODY_BYTES = 16 * 1024;

function send(res: ServerResponse, status: number, body?: unknown): void {
  if (body === undefined) {
    res.writeHead(status).end();
    return;
  }
  res
    .writeHead(status, { "content-type": "application/json" })
    .end(JSON.stringify(body));
}

function present(link: Link, origin: string) {
  return {
    slug: link.slug,
    url: link.url,
    shortUrl: `${origin}/${link.slug}`,
    hits: link.hits,
    createdAt: link.createdAt.toISOString(),
    expiresAt: link.expiresAt?.toISOString() ?? null,
  };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new Error("body too large");
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

export function createApp(store = new LinkStore()): Server {
  return createServer(async (req, res) => {
    const origin = `http://${req.headers.host ?? "localhost"}`;
    const { pathname } = new URL(req.url ?? "/", origin);

    if (req.method === "GET" && pathname === "/healthz") {
      return send(res, 200, { status: "ok", links: store.size });
    }

    if (req.method === "POST" && pathname === "/links") {
      let body: Record<string, unknown>;
      try {
        body = (await readJson(req)) as Record<string, unknown>;
      } catch {
        return send(res, 400, {
          error: "request body must be JSON under 16 KB",
        });
      }
      const target = normalizeTarget(body.url);
      if (!target.ok) return send(res, 422, { error: target.reason });

      let slug: string | undefined;
      if (body.slug !== undefined) {
        slug = String(body.slug);
        const check = checkCustomSlug(slug);
        if (!check.ok) return send(res, 422, { error: check.reason });
      }
      const ttl = body.ttlSeconds;
      if (
        ttl !== undefined &&
        (typeof ttl !== "number" || !Number.isInteger(ttl) || ttl <= 0)
      ) {
        return send(res, 422, {
          error: "ttlSeconds must be a positive integer",
        });
      }

      try {
        const link = store.create({ url: target.url, slug, ttlSeconds: ttl });
        return send(res, 201, present(link, origin));
      } catch (err) {
        if (err instanceof SlugTakenError)
          return send(res, 409, { error: err.message });
        throw err;
      }
    }

    const stats = pathname.match(/^\/links\/([^/]+)$/);
    if (req.method === "GET" && stats?.[1]) {
      const link = store.get(stats[1]);
      return link
        ? send(res, 200, present(link, origin))
        : send(res, 404, { error: "not found" });
    }

    const redirect = pathname.match(/^\/([^/]+)$/);
    if (req.method === "GET" && redirect?.[1]) {
      const url = store.resolve(redirect[1]);
      if (!url) return send(res, 404, { error: "not found" });
      res.writeHead(302, { location: url }).end();
      return;
    }

    send(res, 404, { error: "not found" });
  });
}
