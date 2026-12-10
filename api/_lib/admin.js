/**
 * Researcher authentication and data operations.
 *
 * The researcher signs in at /admin with ADMIN_PASSWORD. The server then
 * sets an HttpOnly, Secure cookie holding an expiry signed with
 * ADMIN_SESSION_SECRET; every admin request checks it. No participant data
 * is ever served without it.
 */
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { select, remove, removeObjects } from './supabase.js';
import { fail, isUuid } from './http.js';

const COOKIE = 'hp_admin';
const SESSION_HOURS = 8;

const secret = () => process.env.ADMIN_SESSION_SECRET || '';
export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && secret().length >= 16);

const sign = (value) => createHmac('sha256', secret()).update(value).digest('base64url');
const same = (a, b) => {
  const x = createHash('sha256').update(String(a)).digest();
  const y = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(x, y);
};

export function checkPassword(password) {
  return adminConfigured() && typeof password === 'string' && same(password, process.env.ADMIN_PASSWORD);
}

export function sessionCookie() {
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const value = `${exp}.${sign(String(exp))}`;
  return `${COOKIE}=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function requireAdmin(req) {
  if (!adminConfigured()) fail(503, 'admin_not_configured', 'Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel.');
  const raw = String(req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  const [exp, mac] = (raw?.slice(COOKIE.length + 1) || '').split('.');
  if (!exp || !mac || !same(mac, sign(exp)) || Number(exp) < Date.now()) fail(401, 'not_signed_in');
}

/* ---------- filters (whitelisted columns, validated values) ---------- */

const FILTERS = {
  responses: {
    question_id: /^q\d{2}$/, participant_group: /^(3-7|8-13|14\+)$/, question_lang: /^(en|zh)$/,
    response_lang: /^(en|zh|mixed|unknown)$/, response_method: /^(voice|text)$/,
    transcription_status: /^[a-z_]+$/, participant_id: /^[0-9a-f-]{36}$/i,
  },
  participant_questions: {
    participant_group: /^(3-7|8-13|14\+)$/, interface_lang: /^(en|zh)$/, question_lang: /^(en|zh|mixed|unknown)$/,
    submission_method: /^(voice|text)$/, transcription_status: /^[a-z_]+$/, participant_id: /^[0-9a-f-]{36}$/i,
  },
  participants: { participant_group: /^(3-7|8-13|14\+)$/, interface_lang: /^(en|zh)$/, id: /^[0-9a-f-]{36}$/i },
  dealt_questions: { question_id: /^q\d{2}$/, age_group: /^(3-7|8-13|14\+)$/, lang: /^(en|zh)$/, participant_id: /^[0-9a-f-]{36}$/i },
};
const ORDER = {
  responses: 'submitted_at.desc', participant_questions: 'submitted_at.desc',
  participants: 'created_at.desc', dealt_questions: 'created_at.desc',
};
export const TABLES = Object.keys(FILTERS);

export function buildQuery(table, params, { limitRows = 5000 } = {}) {
  if (!FILTERS[table]) fail(400, 'bad_table');
  const parts = ['select=*', `order=${ORDER[table]}`, `limit=${limitRows}`];
  for (const [col, re] of Object.entries(FILTERS[table])) {
    const v = params.get(col);
    if (!v) continue;
    if (!re.test(v)) fail(400, 'bad_filter', col);
    parts.push(`${col}=eq.${encodeURIComponent(v)}`);
  }
  // "incomplete transcriptions": anything not completed, for voice entries
  if (params.get('incomplete') === '1' && (table === 'responses' || table === 'participant_questions')) {
    parts.push('transcription_status=in.(pending,processing,failed,not_configured)');
  }
  return parts.join('&');
}

/* ---------- export ---------- */

const CSV_COLUMNS = {
  responses: ['id', 'participant_id', 'participant_group', 'question_id', 'question_text', 'question_lang',
    'response_method', 'response_lang', 'audio_path', 'audio_mime_type', 'duration_seconds',
    'transcript_original', 'transcript_corrected', 'written_response', 'transcription_status',
    'consent_given', 'consent_version', 'submitted_at'],
  participant_questions: ['id', 'participant_id', 'participant_group', 'interface_lang', 'submission_method',
    'question_lang', 'audio_path', 'audio_mime_type', 'duration_seconds', 'transcript_original',
    'transcript_corrected', 'written_question', 'transcription_status', 'consent_given', 'consent_version', 'submitted_at'],
  participants: ['id', 'participant_group', 'interface_lang', 'consent_given', 'consent_version', 'consented_at', 'created_at'],
  dealt_questions: ['id', 'created_at', 'participant_id', 'session_id', 'question_id', 'age_group', 'key', 'lang'],
};

/**
 * CSV for spreadsheets. Text is kept exactly, except that a cell starting
 * with = + - or @ gets a leading apostrophe so a spreadsheet cannot run it
 * as a formula. The JSON export is always byte-for-byte unaltered.
 */
export function toCsv(table, rows) {
  const cols = CSV_COLUMNS[table];
  const cell = (v) => {
    if (v == null) return '';
    let s = typeof v === 'string' ? v : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
}

/* ---------- deleting a participant's data ---------- */

export async function deleteParticipants(ids) {
  const clean = ids.filter(isUuid);
  if (!clean.length) return { participants: 0, files: 0 };
  const list = clean.join(',');
  const audio = await select('audio_files', `participant_id=in.(${list})&select=path`);
  const paths = audio.map((a) => a.path);
  await removeObjects(paths);
  await remove('dealt_questions', `participant_id=in.(${list})`);
  const gone = await remove('participants', `id=in.(${list})`); // cascades to responses, questions, audio_files
  return { participants: gone.length, files: paths.length };
}
