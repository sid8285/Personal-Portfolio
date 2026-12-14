import { createServer } from "node:http";
import { handle, memoryStore } from "../amplify/functions/guestbook/core";

// A local stand-in for the guestbook backend: the same request handling and rules, with entries
// kept in memory (restarting empties it). Run `npm run guestbook:dev`, then run or build the site
// with VITE_GUESTBOOK_URL=http://localhost:8787.
//
// Moderation works too: `GUESTBOOK_URL=http://localhost:8787 GUESTBOOK_ADMIN_TOKEN=local-admin-token-for-testing npm run guestbook:admin`.
// Send an x-test-ip header to pretend to be another network.

const PORT = Number(process.env.PORT ?? 8787);
const store = memoryStore();
const cors = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type" };
const config = { salt: "dev", allowedOrigins: [], adminToken: process.env.GUESTBOOK_ADMIN_TOKEN ?? "local-admin-token-for-testing" };

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors).end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const headers = Object.fromEntries(Object.entries(req.headers).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
  const sourceIp = headers["x-test-ip"] ?? req.socket.remoteAddress ?? "local";
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const response = await handle({ method: req.method ?? "GET", path, headers, body: Buffer.concat(chunks).toString("utf8") || null, sourceIp }, store, config);
  res.writeHead(response.status, { "content-type": "application/json", ...cors, ...response.headers }).end(JSON.stringify(response.body));
}).listen(PORT, () => console.log(`guestbook dev server on http://localhost:${PORT}`));
