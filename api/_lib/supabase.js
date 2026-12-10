/**
 * Server-only access to Supabase with the secret (service role) key, over
 * the REST and Storage HTTP APIs, so no client library is needed.
 * This file runs only in Vercel Functions; the key never reaches a browser.
 */
export const BUCKET = 'recordings';

export function config() {
  // NEXT_PUBLIC_SUPABASE_URL is the name Vercel's Supabase integration uses
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, key, ready: Boolean(url && key) };
}

function headers(extra = {}) {
  const { key } = config();
  const h = { apikey: key, ...extra };
  // Legacy service_role keys are JWTs and also go in Authorization;
  // the newer sb_secret_… keys are sent as apikey only.
  if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`;
  return h;
}

export class SupabaseError extends Error {
  constructor(status, body) {
    super(`Supabase ${status}: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
    this.status = status;
    this.body = body;
    this.code = body?.code ?? body?.error ?? null;
  }
}

async function parse(res) {
  const text = await res.text();
  let body = text;
  try { body = text ? JSON.parse(text) : null; } catch { /* keep text */ }
  if (!res.ok) throw new SupabaseError(res.status, body);
  return body;
}

/* ---------- database (PostgREST) ---------- */

export async function select(table, query = '', { count = false } = {}) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
    headers: headers(count ? { Prefer: 'count=exact' } : {}),
  });
  const rows = await parse(res);
  if (!count) return rows;
  const range = res.headers.get('content-range') || '';
  return { rows, total: Number(range.split('/')[1] ?? rows.length) };
}

export async function insert(table, row) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(row),
  });
  const rows = await parse(res);
  return rows?.[0] ?? null;
}

export async function upsert(table, row, onConflict) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: headers({
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    }),
    body: JSON.stringify(row),
  });
  const rows = await parse(res);
  return rows?.[0] ?? null;
}

export async function update(table, query, patch) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
    method: 'PATCH',
    headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(patch),
  });
  return parse(res);
}

export async function remove(table, query) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
    method: 'DELETE',
    headers: headers({ Prefer: 'return=representation' }),
  });
  return parse(res);
}

export async function rpc(fn, args) {
  const { url } = config();
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(args),
  });
  return parse(res);
}

/** True when an insert failed because the row already exists. */
export const isDuplicate = (err) => err instanceof SupabaseError && (err.code === '23505' || err.status === 409);

/* ---------- storage ---------- */

const enc = (path) => path.split('/').map(encodeURIComponent).join('/');

/** A one-time URL the browser can upload a single file to, straight to Supabase. */
export async function signedUploadUrl(path) {
  const { url } = config();
  const res = await fetch(`${url}/storage/v1/object/upload/sign/${BUCKET}/${enc(path)}`, {
    method: 'POST',
    headers: headers({ 'x-upsert': 'true' }),
  });
  const body = await parse(res);
  // body.url is relative to /storage/v1, e.g. /object/upload/sign/recordings/…?token=…
  return `${url}/storage/v1${body.url}`;
}

/** A short-lived download link (researcher only). */
export async function signedDownloadUrl(path, expiresIn = 600, download = false) {
  const { url } = config();
  const res = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${enc(path)}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ expiresIn }),
  });
  const body = await parse(res);
  const link = `${url}/storage/v1${body.signedURL ?? body.signedUrl}`;
  return download ? `${link}&download=${encodeURIComponent(path.split('/').pop())}` : link;
}

/** Size and type of a stored file, or null if it is not there. */
export async function objectInfo(path) {
  const { url } = config();
  const res = await fetch(`${url}/storage/v1/object/info/authenticated/${BUCKET}/${enc(path)}`, {
    headers: headers(),
  });
  if (res.status === 404 || res.status === 400) return null;
  const body = await parse(res);
  return {
    size: Number(body.size ?? body.metadata?.size ?? 0),
    mimeType: body.content_type ?? body.metadata?.mimetype ?? null,
  };
}

export async function download(path) {
  const { url } = config();
  const res = await fetch(`${url}/storage/v1/object/authenticated/${BUCKET}/${enc(path)}`, { headers: headers() });
  if (!res.ok) throw new SupabaseError(res.status, await res.text());
  return new Uint8Array(await res.arrayBuffer());
}

export async function removeObjects(paths) {
  if (!paths.length) return [];
  const { url } = config();
  const res = await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: paths }),
  });
  return parse(res);
}
