/**
 * Small helpers shared by the API routes: JSON replies, input checks,
 * rate limiting and the participant/consent rules.
 */
import { createHmac } from 'node:crypto';
import { config, rpc, select } from './supabase.js';

export const LIMITS = {
  maxRecordingBytes: 25 * 1024 * 1024,   // matches the bucket's file_size_limit
  maxRecordingSeconds: 600,              // the recorder stops itself at 10 minutes
  maxWrittenResponse: 20000,
  maxWrittenQuestion: 5000,
  maxTranscript: 20000,
};

export const GROUPS = ['3-7', '8-13', '14+'];
export const LANGS = ['en', 'zh'];
export const AUDIO_TYPES = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID.test(v);

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}
export const fail = (status, code, message) => { throw new HttpError(status, code, message); };

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** Wrap a handler: method check, readiness check, JSON body, error replies. */
export function route(methods, handler) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) fail(405, 'method_not_allowed');
      if (!config().ready) fail(503, 'not_configured', 'Supabase server credentials are not set.');
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { fail(400, 'bad_json'); } }
      await handler(req, res, body ?? {});
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { ok: false, error: err.code, message: err.message });
      console.error(err);
      send(res, 500, { ok: false, error: 'server_error' });
    }
  };
}

export function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

/** IP addresses are only ever kept as a keyed hash, for rate limiting. */
export function ipKey(req) {
  return createHmac('sha256', config().key || 'salt').update(clientIp(req)).digest('hex').slice(0, 24);
}

/** Allow at most `max` calls per `windowSeconds` for this bucket. */
export async function limit(bucket, max, windowSeconds) {
  const ok = await rpc('hit_rate_limit', { p_bucket: bucket, p_max: max, p_window_seconds: windowSeconds });
  if (ok !== true) fail(429, 'rate_limited', 'Too many requests. Please wait a moment and try again.');
}

/** The participant must exist and have consented. */
export async function requireParticipant(id) {
  if (!isUuid(id)) fail(400, 'bad_participant');
  const rows = await select('participants', `id=eq.${id}&select=id,participant_group,consent_given,consent_version`);
  const p = rows?.[0];
  if (!p || !p.consent_given) fail(403, 'no_consent', 'Consent has not been recorded for this participant.');
  return p;
}

export const text = (v, max) => {
  if (v == null) return null;
  if (typeof v !== 'string') fail(400, 'bad_text');
  if (v.length > max) fail(413, 'text_too_long');
  return v;
};

/**
 * The language of a piece of text, judged only from its characters:
 * Chinese characters vs Latin letters. Used for `response_lang`.
 */
export function detectLang(str) {
  if (!str || !str.trim()) return 'unknown';
  const han = (str.match(/[㐀-鿿豈-﫿]/g) || []).length;
  const latin = (str.match(/[A-Za-z]/g) || []).length;
  if (!han && !latin) return 'unknown';
  if (han && latin) {
    const hanShare = han / (han + latin / 4); // ~4 letters per English word ≈ 1 character
    if (hanShare > 0.85) return 'zh';
    if (hanShare < 0.15) return 'en';
    return 'mixed';
  }
  return han ? 'zh' : 'en';
}
