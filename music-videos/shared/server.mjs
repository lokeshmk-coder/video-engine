/*
 * Static file server shared by every music video and the branding scripts.
 * Rooted at music-videos/, so a release's page is /<release>/index.html and
 * shared files are /artist.mjs and /shared/*. Merged from the per-release
 * copies (001-coffee-at-2am, 002-first-light), which were identical apart
 * from their root depth and default page.
 */
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, extname, normalize, dirname } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** Static file server rooted at music-videos/. `home` is what "/" serves. Returns { url, close }. */
export function startServer(port = 0, home = '/002-first-light/index.html') {
  const server = http.createServer((req, res) => {
    try {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = home;
      const abs = normalize(join(ROOT, p));
      if (!abs.startsWith(ROOT) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      const type = TYPES[extname(abs)] || 'application/octet-stream';
      const size = fs.statSync(abs).size;
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': size,
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      fs.createReadStream(abs).pipe(res);
    } catch (e) {
      res.writeHead(500); res.end(String(e));
    }
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const { port: p } = server.address();
      resolve({ url: `http://127.0.0.1:${p}`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}
