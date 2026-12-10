/**
 * Local preview with a working backend: serves the site and runs the real
 * /api handlers against the in-memory mock (no real data, no keys).
 *   node tests/dev-server.js   →   http://localhost:5179
 * Add ?mock=fail-transcribe or ?mock=ok to the /mock URL to flip behaviour.
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, objects, knobs, server as mock } from './mock-backend.js';

const root = fileURLToPath(new URL('..', import.meta.url));
await new Promise((r) => mock.listen(0, r));
const mockUrl = `http://127.0.0.1:${mock.address().port}`;
Object.assign(process.env, {
  SUPABASE_URL: mockUrl, SUPABASE_SECRET_KEY: 'sb_secret_test', QUICKROUTER_API_KEY: 'qr-test',
  QUICKROUTER_BASE_URL: mockUrl, ADMIN_PASSWORD: 'dev', ADMIN_SESSION_SECRET: 'd'.repeat(32), CRON_SECRET: 'dev',
});
const routes = {};
for (const name of ['participant', 'recording', 'submit', 'admin', 'cron', 'health']) {
  routes[name] = (await import(`../api/${name}.js`)).default;
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/mock') {
    knobs.transcribeFails = url.searchParams.get('mode') === 'fail-transcribe';
    knobs.rateLimited = url.searchParams.get('mode') === 'refuse';
    knobs.transcriptText = url.searchParams.get('text') || knobs.transcriptText;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ knobs, db, objects: [...objects.keys()] }, null, 2));
  }
  const api = url.pathname.match(/^\/api\/(\w+)$/);
  if (api && routes[api[1]]) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString();
    req.body = raw ? JSON.parse(raw) : {};
    // dev only: the Secure cookie would not be stored over http
    const setHeader = res.setHeader.bind(res);
    res.setHeader = (k, v) => setHeader(k, k.toLowerCase() === 'set-cookie' ? String(v).replace('; Secure', '') : v);
    return routes[api[1]](req, res);
  }
  // the real upload goes to Supabase; here, to the mock
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try {
    let body = await readFile(join(root, path));
    // point the browser's direct Supabase calls at the mock, not the real project
    if (path.endsWith('data/supabase.js')) body = body.toString().replace(/url: '[^']+'/, `url: '${mockUrl}'`);
    res.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
}).listen(5179, () => console.log('dev server on http://localhost:5179 (mock backend', mockUrl, ')'));
