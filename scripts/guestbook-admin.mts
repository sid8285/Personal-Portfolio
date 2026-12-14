import { existsSync, readFileSync } from "node:fs";
import { newAdminToken } from "../amplify/functions/guestbook/core";

// Moderates the Dog Park guestbook.
//
//   npm run guestbook:admin                 list everything: held for review, public, hidden
//   npm run guestbook:admin -- approve <id> show an entry on the site
//   npm run guestbook:admin -- hide <id>    take an entry down (kept, just not shown)
//   npm run guestbook:admin -- review <id>  put an entry back in the review queue
//   npm run guestbook:admin -- token        print a new random admin token to set up with
//
// <id> is the short id the list prints (or any unique part of the full one).
// Needs GUESTBOOK_ADMIN_TOKEN (the same value set in the Amplify console) and, if there's no
// amplify_outputs.json here, GUESTBOOK_URL (the guestbook's address).

type Entry = { id: string; name: string; at: string; status: string };

const [command = "list", target] = process.argv.slice(2);

if (command === "token") {
  console.log(newAdminToken());
  process.exit(0);
}

const outputs = existsSync("amplify_outputs.json") ? JSON.parse(readFileSync("amplify_outputs.json", "utf8")) : {};
const base = (process.env.GUESTBOOK_URL ?? outputs?.custom?.guestbookUrl ?? "").replace(/\/+$/, "");
const token = process.env.GUESTBOOK_ADMIN_TOKEN;
if (!base || !token) {
  console.error("Set GUESTBOOK_ADMIN_TOKEN, and GUESTBOOK_URL if there's no amplify_outputs.json here.");
  process.exit(1);
}

async function call(method: string, body?: unknown) {
  const response = await fetch(`${base}/admin`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`${response.status}: ${data.message ?? "failed"}`);
    process.exit(1);
  }
  return data;
}

const shortId = (id: string) => id.split("#")[1]?.slice(0, 8) ?? id;
const all = (await call("GET")) as Record<"public" | "review" | "hidden", Entry[]>;

if (command === "list") {
  for (const status of ["review", "public", "hidden"] as const) {
    const entries = all[status];
    console.log(`\n${status.toUpperCase()} (${entries.length})`);
    for (const entry of entries) console.log(`  ${shortId(entry.id)}  ${entry.at.slice(0, 10)}  ${entry.name}`);
  }
  process.exit(0);
}

const status = { approve: "public", hide: "hidden", review: "review" }[command];
if (!status || !target) {
  console.error("Usage: npm run guestbook:admin -- [list | approve <id> | hide <id> | review <id> | token]");
  process.exit(1);
}
const matches = [...all.public, ...all.review, ...all.hidden].filter((entry) => entry.id.includes(target));
if (matches.length !== 1) {
  console.error(matches.length ? `"${target}" matches ${matches.length} entries; use more of the id.` : `No entry matches "${target}".`);
  process.exit(1);
}
await call("POST", { id: matches[0].id, status });
console.log(`${matches[0].name}: now ${status}.`);
