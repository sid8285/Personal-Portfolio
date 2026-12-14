import { createHash, randomUUID } from "node:crypto";
import { checkName } from "./rules";

// The guestbook's request handling, independent of where entries are stored (DynamoDB in
// production, memory for local testing). Spam rules, all checked together so nothing is half
// written when one fails:
//   1. one entry per browser (its random visitor id, stored only as a hash),
//   2. at most NETWORK_DAILY_LIMIT entries a day from one network (IP address, stored only as a
//      salted hash that changes daily and expires after two days),
//   3. the same name at most once a day,
//   4. bots: a hidden field people never fill in, and a minimum time between opening the form
//      and sending it.

export const NETWORK_DAILY_LIMIT = 3;
const MIN_FORM_MS = 1500;
const LIST_LIMIT = 500;
const DAY_SECONDS = 24 * 60 * 60;

export interface Entry {
  name: string;
  at: string;
}

export type AddResult =
  | { ok: true }
  | { ok: false; reason: "visitor"; existing: Entry }
  | { ok: false; reason: "network" | "name" };

export interface Store {
  list(limit: number): Promise<Entry[]>;
  /** Adds the entry only if all three limits allow it; nothing is written otherwise. */
  add(input: { entry: Entry; id: string; visitorKey: string; nameKey: string; networkKey: string; nowSeconds: number; networkLimit: number }): Promise<AddResult>;
}

export interface Request {
  method: string;
  body: string | null;
  sourceIp: string;
}

export interface Response {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);

export async function handle(request: Request, store: Store, salt: string, now = new Date()): Promise<Response> {
  if (request.method === "GET") {
    const entries = await store.list(LIST_LIMIT);
    return { status: 200, body: { entries }, headers: { "cache-control": "public, max-age=15" } };
  }
  if (request.method !== "POST") return { status: 405, body: { message: "Method not allowed." } };

  let input: { name?: unknown; visitorId?: unknown; website?: unknown; elapsedMs?: unknown };
  try {
    input = JSON.parse(request.body ?? "{}");
  } catch {
    return { status: 400, body: { message: "Bad request." } };
  }

  const entry: Entry = { name: "", at: now.toISOString() };
  // Bots: answer as if it worked and store nothing.
  if ((typeof input.website === "string" && input.website !== "") || typeof input.elapsedMs !== "number" || input.elapsedMs < MIN_FORM_MS) {
    return { status: 201, body: { entry: { ...entry, name: typeof input.name === "string" ? input.name.slice(0, 24) : "" } } };
  }
  if (typeof input.visitorId !== "string" || !/^[\w-]{16,64}$/.test(input.visitorId)) {
    return { status: 400, body: { message: "Bad request." } };
  }
  const checked = checkName(input.name);
  if (!checked.ok) return { status: 400, body: { message: checked.message } };
  entry.name = checked.name;

  const day = now.toISOString().slice(0, 10);
  const result = await store.add({
    entry,
    id: randomUUID(),
    visitorKey: hash(`visitor:${input.visitorId}`),
    nameKey: checked.key,
    networkKey: hash(`network:${day}:${salt}:${request.sourceIp}`),
    nowSeconds: Math.floor(now.getTime() / 1000),
    networkLimit: NETWORK_DAILY_LIMIT,
  });
  if (result.ok) return { status: 201, body: { entry } };
  switch (result.reason) {
    case "visitor":
      return { status: 409, body: { message: "You've already signed from this browser.", entry: result.existing } };
    case "network":
      return { status: 429, body: { message: "Lots of paw prints from your network today. Try again tomorrow." } };
    case "name":
      return { status: 409, body: { message: "Someone signed with that name today. Add a last initial?" } };
  }
}

export { DAY_SECONDS };

/** Keeps everything in memory: for local testing only. */
export function memoryStore(): Store {
  const entries: Entry[] = [];
  const visitors = new Map<string, Entry>();
  const names = new Map<string, number>();
  const networks = new Map<string, number>();
  return {
    async list(limit) {
      return entries.slice(0, limit);
    },
    async add({ entry, visitorKey, nameKey, networkKey, nowSeconds, networkLimit }) {
      const existing = visitors.get(visitorKey);
      if (existing) return { ok: false, reason: "visitor", existing };
      if ((names.get(nameKey) ?? 0) > nowSeconds) return { ok: false, reason: "name" };
      if ((networks.get(networkKey) ?? 0) >= networkLimit) return { ok: false, reason: "network" };
      visitors.set(visitorKey, entry);
      names.set(nameKey, nowSeconds + DAY_SECONDS);
      networks.set(networkKey, (networks.get(networkKey) ?? 0) + 1);
      entries.unshift(entry);
      return { ok: true };
    },
  };
}
