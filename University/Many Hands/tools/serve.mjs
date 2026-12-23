// Serves this folder with the two headers that let workers share memory. Usage: npm start [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const port = Number(process.argv[2] ?? 4190);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://local").pathname);
  const file = join(root, path.endsWith("/") ? `${path}index.html` : path);
  const headers = { "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp", "cache-control": "no-store" };
  try {
    if (!file.startsWith(root + sep)) throw new Error("Outside the folder");
    const body = await readFile(file);
    response.writeHead(200, { ...headers, "content-type": types[extname(file)] ?? "text/plain" }).end(body);
  } catch {
    response.writeHead(404, headers).end("Not found");
  }
}).listen(port, () => console.log(`Many Hands: http://localhost:${port}/`));
