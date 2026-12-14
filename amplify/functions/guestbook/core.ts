import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { checkName } from "./rules";

// The guestbook's request handling, independent of where entries are stored (DynamoDB in
// production, memory for local testing).
//
// Signing (POST /):
//   - only from the site itself: the browser's Origin must be one of the site's addresses, and the
//     body must be JSON (which other sites can't send without the browser asking first),
//   - one entry per browser (its random visitor id, stored only as a hash),
//   - at most NETWORK_DAILY_LIMIT a day from one network (an IPv4 address, or an IPv6 /64 block,
//     which is what one home connection gets), stored only as a salted daily hash that expires,
//   - at most BLOCK_DAILY_LIMIT a day from one provider's block of addresses (an IPv4 /24 or an
//     IPv6 /48), so one host or one batch of cheap addresses can't use up the site's day,
//   - at most SITE_DAILY_LIMIT a day in all, so the list can't be flooded from many networks.
//     Filling it now takes SITE_DAILY_LIMIT / BLOCK_DAILY_LIMIT separate blocks (a CAPTCHA would
//     be the next step if that ever happens),
//   - names checked by rules.ts. Borderline names, and anything that looks like a bot (a hidden
//     field filled in, or sent too fast), are saved but held for review rather than shown or
//     dropped, so a real visitor is never told "you're in" when they aren't.
//   All the limits and the write are one transaction: nothing is half written.
//
// Reading (GET /): the public list, newest first.
//
// Moderation (/admin, with the admin token): list everything including held entries, and set any
// entry to public, review or hidden. See scripts/guestbook-admin.ts.

export const NETWORK_DAILY_LIMIT = 3;
export const BLOCK_DAILY_LIMIT = 10;
export const SITE_DAILY_LIMIT = 300;
export const DAY_SECONDS = 24 * 60 * 60;
const MIN_FORM_MS = 1500;
const LIST_LIMIT = 500;
const MAX_BODY_BYTES = 4096;

export type Status = "public" | "review" | "hidden";
export const STATUSES: Status[] = ["public", "review", "hidden"];

export interface Entry {
  /** Unique and sortable: the time it was signed, then a random id. */
  id: string;
  name: string;
  at: string;
  status: Status;
}

export type AddResult = { ok: true } | { ok: false; reason: "visitor"; existing: Entry } | { ok: false; reason: "network" | "block" | "site" };

export interface Store {
  /** Entries with the given status, newest first. */
  list(status: Status, limit: number): Promise<Entry[]>;
  /** Adds the entry only if every limit allows it; nothing is written otherwise. */
  add(input: {
    entry: Entry;
    visitorKey: string;
    networkKey: string;
    blockKey: string;
    siteKey: string;
    nowSeconds: number;
    networkLimit: number;
    blockLimit: number;
    siteLimit: number;
  }): Promise<AddResult>;
  /** Moves an entry to another status. False if there's no such entry. */
  setStatus(id: string, status: Status): Promise<boolean>;
}

export interface Request {
  method: string;
  path: string;
  /** Header names in lower case. */
  headers: Record<string, string | undefined>;
  body: string | null;
  sourceIp: string;
}

export interface Response {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

export interface Config {
  salt: string;
  /** The site's own addresses (https://example.com). Empty means any, for local testing only. */
  allowedOrigins: string[];
  /** Unlocks /admin. Unset or short: moderation is off. */
  adminToken?: string;
  now?: Date;
}

const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);

/** An IPv6 address's eight groups, written out in full (lower case, no leading zeros). */
function ipv6Groups(ip: string): string[] {
  const [head, tail = ""] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  return [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right].map((group) => group.replace(/^0+(?=.)/, ""));
}

const ipv4Of = (ip: string) => ip.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i)?.[1];

/** What counts as one network: an IPv4 address, or the first 64 bits of an IPv6 address. */
export function networkOf(ip: string): string {
  const v4 = ipv4Of(ip);
  if (v4) return v4;
  if (!ip.includes(":")) return ip;
  return ipv6Groups(ip).slice(0, 4).join(":") + "::/64";
}

/** One provider's block of addresses: an IPv4 /24, or an IPv6 /48. */
export function blockOf(ip: string): string {
  const v4 = ipv4Of(ip);
  if (v4) return v4.split(".").slice(0, 3).join(".") + ".0/24";
  if (!ip.includes(":")) return ip;
  return ipv6Groups(ip).slice(0, 3).join(":") + "::/48";
}

/** Public view of an entry: no id, no status. */
const publicEntry = (entry: Entry) => ({ name: entry.name, at: entry.at });
/** The signer's own view: held entries say so. */
const ownEntry = (entry: Entry) => ({ name: entry.name, at: entry.at, pending: entry.status !== "public" });

function sameSecret(given: string | undefined, expected: string | undefined): boolean {
  if (!given || !expected || expected.length < 24) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

const json = (status: number, body: unknown, headers?: Record<string, string>): Response => ({ status, body, headers });

export async function handle(request: Request, store: Store, config: Config): Promise<Response> {
  const now = config.now ?? new Date();
  const path = request.path.replace(/\/+$/, "") || "/";

  if (path === "/admin") return admin(request, store, config);
  if (path !== "/") return json(404, { message: "Not found." });

  if (request.method === "GET") {
    const entries = await store.list("public", LIST_LIMIT);
    return json(200, { entries: entries.map(publicEntry) }, { "cache-control": "public, max-age=15" });
  }
  if (request.method !== "POST") return json(405, { message: "Method not allowed." });

  // Only the site itself may sign: other sites' pages can't make their visitors sign.
  const origin = request.headers.origin;
  if (config.allowedOrigins.length > 0 && (!origin || !config.allowedOrigins.includes(origin))) {
    return json(403, { message: "Sign from the site itself." });
  }
  if (!(request.headers["content-type"] ?? "").toLowerCase().startsWith("application/json")) {
    return json(415, { message: "Bad request." });
  }
  if (!request.body || Buffer.byteLength(request.body) > MAX_BODY_BYTES) return json(400, { message: "Bad request." });

  let input: unknown;
  try {
    input = JSON.parse(request.body);
  } catch {
    return json(400, { message: "Bad request." });
  }
  if (typeof input !== "object" || input === null || Array.isArray(input)) return json(400, { message: "Bad request." });
  const { name, visitorId, trap, elapsedMs } = input as Record<string, unknown>;

  if (typeof visitorId !== "string" || !/^[\w-]{16,64}$/.test(visitorId)) return json(400, { message: "Bad request." });
  const checked = checkName(name);
  if (!checked.ok) return json(400, { message: checked.message });

  const looksLikeBot = (typeof trap === "string" && trap !== "") || typeof elapsedMs !== "number" || !(elapsedMs >= MIN_FORM_MS);
  const day = now.toISOString().slice(0, 10);
  const at = now.toISOString();
  const entry: Entry = {
    id: `${at}#${randomUUID()}`,
    name: checked.name,
    at,
    status: checked.review || looksLikeBot ? "review" : "public",
  };

  const result = await store.add({
    entry,
    visitorKey: hash(`visitor:${visitorId}`),
    networkKey: hash(`network:${day}:${config.salt}:${networkOf(request.sourceIp)}`),
    blockKey: hash(`block:${day}:${config.salt}:${blockOf(request.sourceIp)}`),
    siteKey: day,
    nowSeconds: Math.floor(now.getTime() / 1000),
    networkLimit: NETWORK_DAILY_LIMIT,
    blockLimit: BLOCK_DAILY_LIMIT,
    siteLimit: SITE_DAILY_LIMIT,
  });
  if (result.ok) return json(201, { entry: ownEntry(entry) });
  switch (result.reason) {
    case "visitor":
      return json(409, { message: "You've already signed from this browser.", entry: ownEntry(result.existing) });
    case "network":
    case "block":
      return json(429, { message: "Lots of paw prints from your network today. Try again tomorrow." });
    case "site":
      return json(429, { message: "The guestbook's had a busy day. Try again tomorrow!" });
  }
}

async function admin(request: Request, store: Store, config: Config): Promise<Response> {
  if (!config.adminToken || config.adminToken.length < 24) return json(404, { message: "Not found." });
  const given = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!sameSecret(given, config.adminToken)) return json(401, { message: "Wrong admin token." });

  if (request.method === "GET") {
    const [visible, review, hidden] = await Promise.all(STATUSES.map((status) => store.list(status, 1000)));
    return json(200, { public: visible, review, hidden }, { "cache-control": "no-store" });
  }
  if (request.method === "POST") {
    let input: { id?: unknown; status?: unknown };
    try {
      input = JSON.parse(request.body ?? "") ?? {};
    } catch {
      return json(400, { message: "Bad request." });
    }
    if (typeof input.id !== "string" || !STATUSES.includes(input.status as Status)) {
      return json(400, { message: `Send {"id": "...", "status": "${STATUSES.join('" | "')}"}.` });
    }
    const found = await store.setStatus(input.id, input.status as Status);
    return found ? json(200, { id: input.id, status: input.status }) : json(404, { message: "No entry with that id." });
  }
  return json(405, { message: "Method not allowed." });
}

/** Keeps the public list for a few seconds, so a burst of page loads costs one database read. */
export function withListCache(store: Store, ms = 10_000): Store {
  let cached: { at: number; entries: Entry[] } | null = null;
  return {
    async list(status, limit) {
      if (status !== "public") return store.list(status, limit);
      if (!cached || Date.now() - cached.at > ms) cached = { at: Date.now(), entries: await store.list("public", LIST_LIMIT) };
      return cached.entries.slice(0, limit);
    },
    async add(input) {
      const result = await store.add(input);
      if (result.ok) cached = null;
      return result;
    },
    async setStatus(id, status) {
      cached = null;
      return store.setStatus(id, status);
    },
  };
}

/** Keeps everything in memory: for local testing only. */
export function memoryStore(): Store {
  const entries: Entry[] = [];
  const visitors = new Map<string, Entry>();
  const counters = new Map<string, number>();
  return {
    async list(status, limit) {
      return entries.filter((entry) => entry.status === status).slice(0, limit);
    },
    async add({ entry, visitorKey, networkKey, blockKey, siteKey, networkLimit, blockLimit, siteLimit }) {
      const existing = visitors.get(visitorKey);
      if (existing) return { ok: false, reason: "visitor", existing };
      const limits = [[`n:${networkKey}`, networkLimit, "network"], [`b:${blockKey}`, blockLimit, "block"], [`s:${siteKey}`, siteLimit, "site"]] as const;
      for (const [key, limit, reason] of limits) if ((counters.get(key) ?? 0) >= limit) return { ok: false, reason };
      visitors.set(visitorKey, entry);
      for (const [key] of limits) counters.set(key, (counters.get(key) ?? 0) + 1);
      entries.unshift(entry);
      return { ok: true };
    },
    async setStatus(id, status) {
      const entry = entries.find((e) => e.id === id);
      if (!entry) return false;
      entry.status = status;
      return true;
    },
  };
}

/** A fresh random admin token, for `npm run guestbook:admin -- token`. */
export const newAdminToken = () => randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
