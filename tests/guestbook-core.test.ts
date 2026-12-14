import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { blockOf, BLOCK_DAILY_LIMIT, handle, memoryStore, networkOf, NETWORK_DAILY_LIMIT, SITE_DAILY_LIMIT, type Store } from "../amplify/functions/guestbook/core";

// The guestbook server's spam limits, origin check and moderation, against the in-memory store.
// Run with `npm test`.

const SITE = "https://dogs.example";
const TOKEN = "test-admin-token-0123456789abcdef";
const config = (now = new Date("2026-12-14T12:00:00Z")) => ({ salt: "salt", allowedOrigins: [SITE], adminToken: TOKEN, now });

type Body = Record<string, unknown>;
const sign = (store: Store, body: Body, options: { ip?: string; origin?: string | null; type?: string; now?: Date } = {}) =>
  handle(
    {
      method: "POST",
      path: "/",
      headers: { origin: options.origin === null ? undefined : (options.origin ?? SITE), "content-type": options.type ?? "application/json" },
      body: JSON.stringify(body),
      sourceIp: options.ip ?? "1.2.3.4",
    },
    store,
    config(options.now),
  );
const visitor = (name: string, extra: Body = {}) => ({ name, visitorId: randomUUID(), trap: "", elapsedMs: 5000, ...extra });
const list = async (store: Store) => ((await handle({ method: "GET", path: "/", headers: {}, body: null, sourceIp: "x" }, store, config())).body as { entries: { name: string }[] }).entries.map((e) => e.name);
const adminCall = (store: Store, method: string, body?: Body, token = TOKEN) =>
  handle({ method, path: "/admin", headers: { authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : null, sourceIp: "x" }, store, config());

test("a visitor signs once per browser", async () => {
  const store = memoryStore();
  const first = visitor("Ann");
  assert.equal((await sign(store, first)).status, 201);
  const again = await sign(store, { ...first, name: "Ann Again" });
  assert.equal(again.status, 409);
  assert.equal((again.body as { entry: { name: string } }).entry.name, "Ann");
  assert.deepEqual(await list(store), ["Ann"]);
});

test("only the site itself can sign", async () => {
  const store = memoryStore();
  assert.equal((await sign(store, visitor("Ann"), { origin: "https://evil.example" })).status, 403);
  assert.equal((await sign(store, visitor("Ann"), { origin: null })).status, 403);
  assert.equal((await sign(store, visitor("Ann"), { type: "text/plain" })).status, 415);
  assert.deepEqual(await list(store), []);
});

test("three a day per network, IPv6 counted by /64 block", async () => {
  const store = memoryStore();
  for (let i = 0; i < NETWORK_DAILY_LIMIT; i++) assert.equal((await sign(store, visitor(`Pup ${"ABC"[i]}`), { ip: `2001:db8:1:2::${i + 1}` })).status, 201);
  assert.equal((await sign(store, visitor("Pup D"), { ip: "2001:db8:1:2:ffff::9" })).status, 429);
  assert.equal((await sign(store, visitor("Pup E"), { ip: "2001:db8:1:3::1" })).status, 201);
  assert.equal(networkOf("2001:0db8:0001:0002:0000:0000:0000:0001"), "2001:db8:1:2::/64");
  assert.equal(networkOf("::ffff:10.0.0.1"), "10.0.0.1");
});

test("ten a day per block of addresses (IPv4 /24, IPv6 /48)", async () => {
  const store = memoryStore();
  for (let i = 0; i < BLOCK_DAILY_LIMIT; i++) assert.equal((await sign(store, visitor(`Pup ${String.fromCharCode(65 + i)}`), { ip: `2001:db8:7:${i}::1` })).status, 201);
  assert.equal((await sign(store, visitor("Pup Z"), { ip: "2001:db8:7:ff::1" })).status, 429);
  assert.equal((await sign(store, visitor("Pup Y"), { ip: "2001:db8:8::1" })).status, 201);
  assert.equal(blockOf("2001:0db8:0007:00ff::1"), "2001:db8:7::/48");
  assert.equal(blockOf("::ffff:10.1.2.3"), "10.1.2.0/24");
  assert.equal(blockOf("10.1.2.3"), "10.1.2.0/24");
});

test("a site-wide daily cap, reset the next day", async () => {
  const store = memoryStore();
  for (let i = 0; i < SITE_DAILY_LIMIT; i++) await sign(store, visitor(`Visitor ${String.fromCharCode(65 + (i % 26))}${Math.floor(i / 26)}`), { ip: `10.${Math.floor(i / 200)}.${i % 200}.1` });
  assert.equal((await sign(store, visitor("One More"), { ip: "10.9.9.9" })).status, 429);
  assert.equal((await sign(store, visitor("One More"), { ip: "10.9.9.9", now: new Date("2026-12-15T12:00:00Z") })).status, 201);
});

test("the same name from two people is fine", async () => {
  const store = memoryStore();
  assert.equal((await sign(store, visitor("Priya"), { ip: "1.1.1.1" })).status, 201);
  assert.equal((await sign(store, visitor("Priya"), { ip: "2.2.2.2" })).status, 201);
});

test("rude names are refused, borderline ones and bots are held, never dropped", async () => {
  const store = memoryStore();
  assert.equal((await sign(store, visitor("poop"))).status, 400);
  const borderline = await sign(store, visitor("Imran Butt"), { ip: "2.2.2.2" });
  assert.equal(borderline.status, 201);
  assert.equal((borderline.body as { entry: { pending: boolean } }).entry.pending, true);
  const hurried = await sign(store, visitor("Quick Fingers", { elapsedMs: 200 }), { ip: "3.3.3.3" });
  assert.equal((hurried.body as { entry: { pending: boolean } }).entry.pending, true);
  const trapped = await sign(store, visitor("Form Filler", { trap: "http://spam" }), { ip: "4.4.4.4" });
  assert.equal((trapped.body as { entry: { pending: boolean } }).entry.pending, true);
  assert.deepEqual(await list(store), []);
});

test("odd bodies get a 400, not a crash", async () => {
  const store = memoryStore();
  for (const body of ["null", "1", "[]", '"x"', "{", "x".repeat(5000)]) {
    const response = await handle({ method: "POST", path: "/", headers: { origin: SITE, "content-type": "application/json" }, body, sourceIp: "x" }, store, config());
    assert.equal(response.status, 400, body.slice(0, 10));
  }
  for (const extra of [{ name: ["x"] }, { visitorId: "../../x" }, { elapsedMs: "5000" }]) {
    assert.ok([400, 201].includes((await sign(store, { ...visitor("Ann"), ...extra })).status));
  }
});

test("moderation: approve, hide, and the token is required", async () => {
  const store = memoryStore();
  await sign(store, visitor("Ann"), { ip: "1.1.1.1" });
  await sign(store, visitor("Dick Van Dyke"), { ip: "2.2.2.2" });
  assert.equal((await adminCall(store, "GET", undefined, "wrong-token-wrong-token-wrong")).status, 401);
  assert.equal((await handle({ method: "GET", path: "/admin", headers: {}, body: null, sourceIp: "x" }, store, { ...config(), adminToken: undefined })).status, 404);

  const all = (await adminCall(store, "GET")).body as Record<string, { id: string; name: string }[]>;
  assert.deepEqual(all.review.map((e) => e.name), ["Dick Van Dyke"]);
  assert.equal((await adminCall(store, "POST", { id: all.review[0].id, status: "public" })).status, 200);
  assert.equal((await adminCall(store, "POST", { id: all.public[0].id, status: "hidden" })).status, 200);
  assert.deepEqual(await list(store), ["Dick Van Dyke"]);
  assert.equal((await adminCall(store, "POST", { id: "nope", status: "public" })).status, 404);
});
