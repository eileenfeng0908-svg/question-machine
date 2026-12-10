/**
 * An in-memory stand-in for Supabase (REST + Storage) and OpenAI's
 * transcription endpoint, used by the tests and the local dev server.
 * It understands just enough of both APIs for this project.
 */
import http from 'node:http';

/* ---------------- mock Supabase + OpenAI ---------------- */
export const db = { participants: [], audio_files: [], responses: [], participant_questions: [], dealt_questions: [], typed_questions: [] };
export const objects = new Map();
export const knobs = { rateLimited: false, transcribeFails: false, transcribeError: null, transcriptText: 'I think a person is behind the words.', lastTranscription: null };
const ROUTER_KEY = 'qr-test';
const PK = { participants: 'id', audio_files: 'path', responses: 'id', participant_questions: 'id' };

function match(row, query) {
  for (const [k, v] of query) {
    if (['select', 'order', 'limit', 'on_conflict'].includes(k)) continue;
    const [op, ...rest] = v.split('.');
    const val = rest.join('.');
    if (op === 'eq' && String(row[k]) !== val) return false;
    if (op === 'is' && val === 'null' && row[k] != null) return false;
    if (op === 'lt' && !(row[k] < val)) return false;
    if (op === 'in') {
      const list = val.replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, ''));
      if (!list.includes(String(row[k]))) return false;
    }
  }
  return true;
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://mock');
  const raw = await readBody(req);
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify(body)); };
  const p = url.pathname;
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  const browserLog = p === '/rest/v1/dealt_questions' && req.method === 'POST'; // the site's own insert-only log

  // QuickRouter's OpenAI-compatible transcription endpoint
  if (p === '/v1/audio/transcriptions' && req.method === 'POST') {
    const form = await new Request('http://x', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: raw }).formData();
    const file = form.get('file');
    knobs.lastTranscription = { auth: req.headers.authorization, model: form.get('model'), file: file?.name, type: file?.type, size: file?.size, prompt: form.get('prompt') };
    if (req.headers.authorization !== `Bearer ${ROUTER_KEY}`) return json(401, { error: { message: 'Invalid token', type: 'new_api_error' } });
    if (knobs.transcribeError === 'model') return json(404, { error: { message: 'This model is currently unavailable: none of the groups you can use has an available channel for it.' } });
    if (knobs.transcribeFails) return json(503, { error: { message: 'service unavailable' } });
    return json(200, { text: knobs.transcriptText });
  }
  if (p === '/audio/transcriptions') return json(404, { message: 'mock: QuickRouter serves this under /v1' });
  if (req.headers.apikey !== 'sb_secret_test' && !browserLog && !p.startsWith('/storage/v1/object/upload/sign/')) return json(401, { message: 'bad key' });

  if (p === '/rest/v1/rpc/hit_rate_limit') return json(200, !knobs.rateLimited);

  const rest = p.match(/^\/rest\/v1\/(\w+)$/);
  if (rest) {
    const table = db[rest[1]];
    const q = [...url.searchParams];
    if (req.method === 'GET') {
      const rows = table.filter((r) => match(r, q));
      res.setHeader('content-range', `0-${rows.length - 1}/${rows.length}`);
      return json(200, rows);
    }
    if (req.method === 'POST') {
      const row = JSON.parse(raw);
      const key = PK[rest[1]];
      const existing = key && table.find((r) => r[key] === row[key]);
      if (existing) {
        if (String(req.headers.prefer).includes('merge-duplicates')) { Object.assign(existing, row); return json(201, [existing]); }
        return json(409, { code: '23505', message: 'duplicate key value' });
      }
      const now = new Date().toISOString();
      const full = { created_at: now, submitted_at: now, consented_at: now, ...row };
      table.push(full);
      return json(201, [full]);
    }
    if (req.method === 'PATCH') {
      const patch = JSON.parse(raw);
      const rows = table.filter((r) => match(r, q));
      rows.forEach((r) => Object.assign(r, patch));
      return json(200, rows);
    }
    if (req.method === 'DELETE') {
      const gone = table.filter((r) => match(r, q));
      db[rest[1]] = table.filter((r) => !gone.includes(r));
      return json(200, gone);
    }
  }

  const sign = p.match(/^\/storage\/v1\/object\/upload\/sign\/recordings\/(.+)$/);
  if (sign && req.method === 'POST') return json(200, { url: `/object/upload/sign/recordings/${sign[1]}?token=t-${sign[1]}` });
  if (sign && req.method === 'PUT') {
    if (url.searchParams.get('token') !== `t-${sign[1]}`) return json(400, { message: 'bad token' });
    objects.set(decodeURIComponent(sign[1]), raw);
    return json(200, { Key: sign[1] });
  }
  const info = p.match(/^\/storage\/v1\/object\/info\/authenticated\/recordings\/(.+)$/);
  if (info) {
    const o = objects.get(decodeURIComponent(info[1]));
    return o ? json(200, { size: o.length }) : json(404, { message: 'not found' });
  }
  const dl = p.match(/^\/storage\/v1\/object\/authenticated\/recordings\/(.+)$/);
  if (dl) {
    const o = objects.get(decodeURIComponent(dl[1]));
    if (!o) return json(404, {});
    res.writeHead(200); return res.end(o);
  }
  const signDl = p.match(/^\/storage\/v1\/object\/sign\/recordings\/(.+)$/);
  if (signDl) return json(200, { signedURL: `/object/sign/recordings/${signDl[1]}?token=dl` });
  if (p === '/storage/v1/object/recordings' && req.method === 'DELETE') {
    const { prefixes } = JSON.parse(raw);
    prefixes.forEach((k) => objects.delete(k));
    return json(200, prefixes.map((name) => ({ name })));
  }
  json(404, { message: `mock: no route ${req.method} ${p}` });
});

