/**
 * A static server for the Astro spike's measurements (#336): serves a built
 * site with the Cache-Control headers netlify.toml sets, plus a year's
 * immutable cache for Astro's hashed /_astro/ files, and answers conditional
 * requests with 304 as Netlify does.
 *
 *   node docs/spikes/2026-12-03-astro/serve.mjs <dir> <port>
 */
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join, normalize } from 'node:path';

const [root, port = '8000'] = process.argv.slice(2);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.pdf': 'application/pdf',
};

function cacheControl(path) {
  if (path.startsWith('/_astro/')) return 'public, max-age=31536000, immutable';
  if (path.startsWith('/assets/images/')) return 'public, max-age=3600, stale-while-revalidate=86400';
  if (path.startsWith('/assets/songbook-covers/')) return 'public, max-age=86400, stale-while-revalidate=604800';
  return 'public, max-age=0, must-revalidate';
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = normalize(join(root, path));
  if (!file.startsWith(normalize(root))) return res.writeHead(403).end();
  let stat;
  try {
    stat = statSync(file);
    if (stat.isDirectory()) {
      if (!path.endsWith('/')) return res.writeHead(301, { Location: `${path}/` }).end();
      file = join(file, 'index.html');
      stat = statSync(file);
    }
  } catch {
    return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
  const etag = `"${createHash('md5').update(`${file}:${stat.size}:${stat.mtimeMs}`).digest('hex')}"`;
  const headers = { 'Cache-Control': cacheControl(path), ETag: etag, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' };
  if (req.headers['if-none-match'] === etag) return res.writeHead(304, headers).end();
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}).listen(Number(port), () => console.log(`Serving ${root} on http://localhost:${port}`));
