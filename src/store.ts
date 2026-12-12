import { generateSlug } from "./slug.ts";

export interface Link {
  slug: string;
  url: string;
  createdAt: Date;
  expiresAt: Date | null;
  hits: number;
}

export interface CreateLinkInput {
  url: string;
  slug?: string;
  ttlSeconds?: number;
}

export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`slug "${slug}" is already taken`);
    this.name = "SlugTakenError";
  }
}

export class LinkStore {
  #links = new Map<string, Link>();
  #now: () => Date;

  constructor(now: () => Date = () => new Date()) {
    this.#now = now;
  }

  create(input: CreateLinkInput): Link {
    const slug = input.slug ?? this.#freshSlug();
    const existing = this.#links.get(slug);
    if (existing && !this.#isExpired(existing)) {
      throw new SlugTakenError(slug);
    }
    const createdAt = this.#now();
    const link: Link = {
      slug,
      url: input.url,
      createdAt,
      expiresAt: input.ttlSeconds
        ? new Date(createdAt.getTime() + input.ttlSeconds * 1000)
        : null,
      hits: 0,
    };
    this.#links.set(slug, link);
    return link;
  }

  get(slug: string): Link | undefined {
    const link = this.#links.get(slug);
    if (!link) return undefined;
    if (this.#isExpired(link)) {
      this.#links.delete(slug);
      return undefined;
    }
    return link;
  }

  resolve(slug: string): string | undefined {
    const link = this.get(slug);
    if (!link) return undefined;
    link.hits += 1;
    return link.url;
  }

  get size(): number {
    return this.#links.size;
  }

  #isExpired(link: Link): boolean {
    return link.expiresAt !== null && link.expiresAt <= this.#now();
  }

  #freshSlug(): string {
    for (let attempt = 0; attempt < 10; attempt++) {
      const slug = generateSlug();
      if (!this.#links.has(slug)) return slug;
    }
    return generateSlug(10);
  }
}
