import { createServer } from "node:http";
import { handle, memoryStore } from "../amplify/functions/guestbook/core";

// A local stand-in for the guestbook backend: the same request handling and spam rules, with
// entries kept in memory. Run `npm run guestbook:dev`, then build or run the site with
// VITE_GUESTBOOK_URL=http://localhost:8787.

const PORT = Number(process.env.PORT ?? 8787);
const store = memoryStore();
const cors = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type" };

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors).end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const sourceIp = (req.headers["x-test-ip"] as string | undefined) ?? req.socket.remoteAddress ?? "local";
  const response = await handle({ method: req.method ?? "GET", body: Buffer.concat(chunks).toString("utf8") || null, sourceIp }, store, "dev");
  res.writeHead(response.status, { "content-type": "application/json", ...cors, ...response.headers }).end(JSON.stringify(response.body));
}).listen(PORT, () => console.log(`guestbook dev server on http://localhost:${PORT}`));
