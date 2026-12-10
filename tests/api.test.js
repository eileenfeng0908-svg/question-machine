/**
 * End-to-end tests of the /api routes with synthetic data, against a small
 * in-memory stand-in for Supabase (REST + Storage) and for OpenAI's
 * transcription endpoint. Run: npm test
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { db, objects, knobs, server } from './mock-backend.js';
import { apiRoot } from '../api/_lib/transcribe.js';

/* ---------------- calling the real handlers ---------------- */
let base;
let routes;

async function call(handler, { method = 'POST', body, url = '/api/x', headers = {} } = {}) {
  const req = { method, body, url, headers: { 'x-forwarded-for': '203.0.113.7', ...headers }, socket: {} };
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      end(data) {
        let parsed = data;
        try { parsed = JSON.parse(data); } catch { /* file */ }
        resolve({ status: this.statusCode, body: parsed, headers: this.headers });
      },
    };
    handler(req, res);
  });
}

/** What the browser does: PUT the file to the signed URL. */
async function browserUpload(uploadUrl, bytes, type) {
  const form = new FormData();
  form.append('', new Blob([bytes], { type }), 'recording');
  // the mock stores the raw multipart body; size is what matters here
  return fetch(uploadUrl, { method: 'PUT', body: form });
}

before(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  Object.assign(process.env, {
    SUPABASE_URL: base,
    SUPABASE_SECRET_KEY: 'sb_secret_test',
    QUICKROUTER_API_KEY: 'qr-test',
    QUICKROUTER_BASE_URL: base, // as given, without /v1
    TRANSCRIPTION_MODEL: 'gpt-4o-mini-transcribe',
    ADMIN_PASSWORD: 'correct horse battery staple',
    ADMIN_SESSION_SECRET: 'x'.repeat(32),
    CRON_SECRET: 'cron-test',
  });
  routes = {
    participant: (await import('../api/participant.js')).default,
    recording: (await import('../api/recording.js')).default,
    submit: (await import('../api/submit.js')).default,
    admin: (await import('../api/admin.js')).default,
    cron: (await import('../api/cron.js')).default,
    health: (await import('../api/health.js')).default,
  };
});
after(() => server.close());

const { CONSENT_VERSION } = await import('../data/consent.js');

async function consent(group = '14+', lang = 'en') {
  const id = randomUUID();
  const r = await call(routes.participant, { body: { participant_id: id, participant_group: group, interface_lang: lang, consent_version: CONSENT_VERSION } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return id;
}

async function record(pid, kind, rid, { type = 'audio/webm', bytes = 'x'.repeat(5000), lang = 'en' } = {}) {
  const u = await call(routes.recording, { body: { action: 'upload-url', participant_id: pid, record_kind: kind, record_id: rid, mime_type: `${type};codecs=opus`, size_bytes: bytes.length, duration_seconds: 4.2 } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  const up = await browserUpload(u.body.upload_url, bytes, type);
  assert.equal(up.status, 200);
  const t = await call(routes.recording, { body: { action: 'transcribe', participant_id: pid, path: u.body.path, interface_lang: lang } });
  return { path: u.body.path, transcribe: t };
}

/* ---------------- the workflows ---------------- */

test('health reports what is configured', async () => {
  const r = await call(routes.health, { method: 'GET' });
  assert.deepEqual([r.body.storage, r.body.transcription, r.body.admin], [true, true, true]);
});

test('nothing is accepted before consent', async () => {
  const r = await call(routes.recording, { body: { action: 'upload-url', participant_id: randomUUID(), record_kind: 'response', record_id: randomUUID(), mime_type: 'audio/webm', size_bytes: 10, duration_seconds: 1 } });
  assert.equal(r.status, 403);
  const old = await call(routes.participant, { body: { participant_id: randomUUID(), interface_lang: 'en', consent_version: 'old' } });
  assert.equal(old.status, 409);
});

test('English voice answer: upload, transcription, correction, submit', async () => {
  const pid = await consent('14+', 'en');
  const rid = randomUUID();
  const { path, transcribe } = await record(pid, 'response', rid);
  assert.equal(path, `${pid}/${rid}.webm`);
  assert.equal(transcribe.body.status, 'completed');
  assert.equal(transcribe.body.text, knobs.transcriptText);

  const corrected = 'I think a person is behind these words.';
  const s = await call(routes.submit, { body: { kind: 'response', id: rid, participant_id: pid, participant_group: '14+', question_id: 'q14', question_lang: 'en', method: 'voice', audio_path: path, transcript_corrected: corrected } });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  const row = db.responses.find((x) => x.id === rid);
  assert.equal(row.transcript_original, knobs.transcriptText, 'machine original kept');
  assert.equal(row.transcript_corrected, corrected, 'correction kept separately');
  assert.equal(row.question_text, 'How do your own experiences shape the way you understand someone else’s story?');
  assert.equal(row.response_lang, 'en');
  assert.equal(row.audio_mime_type, 'audio/webm');
  assert.equal(row.consent_version, CONSENT_VERSION);
  assert.ok(objects.has(path), 'audio kept');
});

test('Chinese voice answer from Safari (audio/mp4) is stored as .m4a and detected as zh', async () => {
  knobs.transcriptText = '我觉得文字背后一定有一个人。';
  const pid = await consent('8-13', 'zh');
  const rid = randomUUID();
  const { path, transcribe } = await record(pid, 'response', rid, { type: 'audio/mp4', lang: 'zh' });
  assert.ok(path.endsWith('.m4a'));
  assert.equal(transcribe.body.status, 'completed');
  const s = await call(routes.submit, { body: { kind: 'response', id: rid, participant_id: pid, participant_group: '8-13', question_id: 'q10', question_lang: 'zh', method: 'voice', audio_path: path, transcript_corrected: '我觉得文字背后一定有一个人在说话。' } });
  assert.equal(s.status, 200);
  const row = db.responses.find((x) => x.id === rid);
  assert.equal(row.response_lang, 'zh');
  assert.equal(row.question_text, '如果你知道了一个故事是谁写的，你对它的感觉会不一样吗？为什么？');
  knobs.transcriptText = 'I think a person is behind the words.';
});

test('written answers keep their exact formatting, in English and Chinese', async () => {
  const pid = await consent('14+', 'en');
  const en = 'First line.\n\n  An indented second paragraph — with “quotes”.';
  const zh = '第一行。\n第二行，保留原样。';
  for (const [written, qlang, expect] of [[en, 'en', 'en'], [zh, 'zh', 'zh']]) {
    const id = randomUUID();
    const s = await call(routes.submit, { body: { kind: 'response', id, participant_id: pid, participant_group: '14+', question_id: 'q04', question_lang: qlang, method: 'text', written } });
    assert.equal(s.status, 200);
    const row = db.responses.find((x) => x.id === id);
    assert.equal(row.written_response, written);
    assert.equal(row.response_lang, expect);
    assert.equal(row.transcription_status, 'not_applicable');
  }
});

test('duplicate submissions are stored once', async () => {
  const pid = await consent();
  const id = randomUUID();
  const body = { kind: 'response', id, participant_id: pid, participant_group: '14+', question_id: 'q01', question_lang: 'en', method: 'text', written: 'Once.' };
  const a = await call(routes.submit, { body });
  const b = await call(routes.submit, { body });
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.equal(b.body.duplicate, true);
  assert.equal(db.responses.filter((x) => x.id === id).length, 1);
  // a recording cannot be re-uploaded for an answer already submitted
  const again = await call(routes.recording, { body: { action: 'upload-url', participant_id: pid, record_kind: 'response', record_id: id, mime_type: 'audio/webm', size_bytes: 10, duration_seconds: 1 } });
  assert.equal(again.status, 409);
});

test('failed transcription: retry works, and audio can be submitted while it is failed', async () => {
  const pid = await consent();
  knobs.transcribeFails = true;
  const rid = randomUUID();
  const { path, transcribe } = await record(pid, 'response', rid);
  assert.equal(transcribe.body.status, 'failed');
  // retry from the participant's side
  knobs.transcribeFails = false;
  const retry = await call(routes.recording, { body: { action: 'transcribe', participant_id: pid, path } });
  assert.equal(retry.body.status, 'completed');

  // another recording submitted while transcription is failing
  knobs.transcribeFails = true;
  const rid2 = randomUUID();
  const second = await record(pid, 'response', rid2);
  assert.equal(second.transcribe.body.status, 'failed');
  const s = await call(routes.submit, { body: { kind: 'response', id: rid2, participant_id: pid, participant_group: '14+', question_id: 'q04', question_lang: 'en', method: 'voice', audio_path: second.path, transcript_corrected: null } });
  assert.equal(s.status, 200);
  assert.equal(db.responses.find((x) => x.id === rid2).transcription_status, 'failed');
  // the researcher retries later; the stored answer gets the original transcript
  knobs.transcribeFails = false;
  const cookie = (await call(routes.admin, { url: '/api/admin?action=login', body: { password: process.env.ADMIN_PASSWORD } })).headers['set-cookie'];
  const r = await call(routes.admin, { url: '/api/admin?action=retranscribe', body: { path: second.path }, headers: { cookie } });
  assert.equal(r.body.status, 'completed');
  const row = db.responses.find((x) => x.id === rid2);
  assert.equal(row.transcription_status, 'completed');
  assert.equal(row.transcript_original, knobs.transcriptText);
  assert.equal(row.response_lang, 'en', 'language filled in from the late transcript');
});

test('failed upload is caught and can be retried', async () => {
  const pid = await consent();
  const rid = randomUUID();
  const u = await call(routes.recording, { body: { action: 'upload-url', participant_id: pid, record_kind: 'response', record_id: rid, mime_type: 'audio/webm', size_bytes: 3000, duration_seconds: 2 } });
  // the upload never arrives
  const t = await call(routes.recording, { body: { action: 'transcribe', participant_id: pid, path: u.body.path } });
  assert.equal(t.status, 409);
  assert.equal(t.body.error, 'upload_missing');
  const s = await call(routes.submit, { body: { kind: 'response', id: rid, participant_id: pid, participant_group: '14+', question_id: 'q04', question_lang: 'en', method: 'voice', audio_path: u.body.path } });
  assert.equal(s.status, 409, 'no answer is stored without its audio');
  // retry: new signed URL, upload succeeds
  const again = await record(pid, 'response', rid);
  assert.equal(again.transcribe.body.status, 'completed');
});

test('limits: size, type, other people\'s recordings, rate limiting', async () => {
  const pid = await consent();
  const big = await call(routes.recording, { body: { action: 'upload-url', participant_id: pid, record_kind: 'response', record_id: randomUUID(), mime_type: 'audio/webm', size_bytes: 30 * 1024 * 1024, duration_seconds: 60 } });
  assert.equal(big.status, 413);
  const exe = await call(routes.recording, { body: { action: 'upload-url', participant_id: pid, record_kind: 'response', record_id: randomUUID(), mime_type: 'application/x-msdownload', size_bytes: 100, duration_seconds: 1 } });
  assert.equal(exe.status, 415);
  const other = await consent();
  const { path } = await record(other, 'response', randomUUID());
  const steal = await call(routes.recording, { body: { action: 'transcribe', participant_id: pid, path } });
  assert.equal(steal.status, 400);
  knobs.rateLimited = true;
  const limited = await call(routes.submit, { body: { kind: 'response', id: randomUUID(), participant_id: pid, participant_group: '14+', question_id: 'q01', question_lang: 'en', method: 'text', written: 'x' } });
  assert.equal(limited.status, 429);
  knobs.rateLimited = false;
});

test('participant questions: written and spoken, stored apart from answers', async () => {
  const pid = await consent('3-7', 'zh');
  const qid = randomUUID();
  const w = await call(routes.submit, { body: { kind: 'participant_question', id: qid, participant_id: pid, participant_group: '3-7', interface_lang: 'zh', method: 'text', written: '机器人会做梦吗？' } });
  assert.equal(w.status, 200);
  const vid = randomUUID();
  knobs.transcriptText = 'Do robots have favourite colours?';
  const { path } = await record(pid, 'participant_question', vid);
  const v = await call(routes.submit, { body: { kind: 'participant_question', id: vid, participant_id: pid, participant_group: '3-7', interface_lang: 'zh', method: 'voice', audio_path: path, transcript_corrected: 'Do robots have a favourite colour?' } });
  assert.equal(v.status, 200);
  assert.equal(db.participant_questions.length, 2);
  assert.equal(db.responses.filter((r) => r.participant_id === pid).length, 0);
  const row = db.participant_questions.find((x) => x.id === vid);
  assert.equal(row.transcript_original, 'Do robots have favourite colours?');
  assert.equal(row.question_lang, 'en');
  // a question's recording cannot be submitted as an answer
  const swap = await call(routes.submit, { body: { kind: 'response', id: vid, participant_id: pid, participant_group: '3-7', question_id: 'q51', question_lang: 'zh', method: 'voice', audio_path: path } });
  assert.equal(swap.status, 400);
  knobs.transcriptText = 'I think a person is behind the words.';
});

test('delete and re-record removes the unsubmitted file', async () => {
  const pid = await consent();
  const rid = randomUUID();
  const { path } = await record(pid, 'response', rid);
  const d = await call(routes.recording, { body: { action: 'discard', participant_id: pid, path } });
  assert.equal(d.status, 200);
  assert.ok(!objects.has(path));
  assert.ok(!db.audio_files.find((a) => a.path === path));
});

test('researcher archive: sign-in required, filters, CSV/JSON export, audio link, delete', async () => {
  const anon = await call(routes.admin, { method: 'GET', url: '/api/admin?action=data&table=responses' });
  assert.equal(anon.status, 401);
  const wrong = await call(routes.admin, { url: '/api/admin?action=login', body: { password: 'nope' } });
  assert.equal(wrong.status, 401);
  const login = await call(routes.admin, { url: '/api/admin?action=login', body: { password: process.env.ADMIN_PASSWORD } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  assert.match(login.headers['set-cookie'], /HttpOnly; Secure; SameSite=Strict/);

  const voice = await call(routes.admin, { method: 'GET', url: '/api/admin?action=data&table=responses&response_method=voice', headers: { cookie } });
  assert.ok(voice.body.rows.length >= 3);
  assert.ok(voice.body.rows.every((r) => r.response_method === 'voice'));
  const zh = await call(routes.admin, { method: 'GET', url: '/api/admin?action=data&table=responses&question_lang=zh', headers: { cookie } });
  assert.ok(zh.body.rows.every((r) => r.question_lang === 'zh'));
  const bad = await call(routes.admin, { method: 'GET', url: '/api/admin?action=data&table=responses&question_id=q1;drop', headers: { cookie } });
  assert.equal(bad.status, 400);

  const csv = await call(routes.admin, { method: 'GET', url: '/api/admin?action=export&table=responses&format=csv', headers: { cookie } });
  assert.match(csv.headers['content-disposition'], /\.csv"/);
  assert.ok(csv.body.startsWith('﻿id,participant_id,participant_group,question_id'));
  assert.ok(csv.body.includes('我觉得文字背后一定有一个人。'), 'Chinese kept in CSV');
  const json = await call(routes.admin, { method: 'GET', url: '/api/admin?action=export&table=participant_questions&format=json', headers: { cookie } });
  assert.equal(json.body.rows.length, 2);
  assert.ok(json.body.rows.every((r) => r.participant_id), 'every row keeps its participant');
  assert.ok(json.body.rows.some((r) => r.submission_method === 'voice' && r.audio_path?.startsWith(`${r.participant_id}/`)), 'voice rows keep their recording path');

  const path = db.responses.find((r) => r.audio_path).audio_path;
  const link = await call(routes.admin, { method: 'GET', url: `/api/admin?action=audio&path=${encodeURIComponent(path)}`, headers: { cookie } });
  assert.match(link.body.url, /\/storage\/v1\/object\/sign\/recordings\//);

  const victim = db.participant_questions[0].participant_id;
  const nope = await call(routes.admin, { url: '/api/admin?action=delete-participant', body: { participant_id: victim, confirm: 'wrong' }, headers: { cookie } });
  assert.equal(nope.status, 400);
  const del = await call(routes.admin, { url: '/api/admin?action=delete-participant', body: { participant_id: victim, confirm: victim }, headers: { cookie } });
  assert.equal(del.body.participants, 1);
  assert.equal(del.body.files, 1);
});

test('CSV keeps text but disarms spreadsheet formulas; JSON is untouched', async () => {
  const { toCsv } = await import('../api/_lib/admin.js');
  const csv = toCsv('participant_questions', [{ id: '1', written_question: '=HYPERLINK("x")', transcript_original: 'a, "b"\nc' }]);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"a, ""b""\nc"'));
});

test('daily clean-up removes unsubmitted recordings and honours RETENTION_DAYS', async () => {
  const pid = await consent();
  const { path } = await record(pid, 'response', randomUUID());
  db.audio_files.find((a) => a.path === path).created_at = new Date(Date.now() - 3 * 86400e3).toISOString();
  const denied = await call(routes.cron, { method: 'GET' });
  assert.equal(denied.status, 401);
  const r = await call(routes.cron, { method: 'GET', headers: { authorization: 'Bearer cron-test' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.orphan_recordings_removed, 1);
  assert.ok(!objects.has(path));

  process.env.RETENTION_DAYS = '30';
  const oldP = await consent();
  db.participants.find((p) => p.id === oldP).consented_at = new Date(Date.now() - 40 * 86400e3).toISOString();
  const r2 = await call(routes.cron, { method: 'GET', headers: { authorization: 'Bearer cron-test' } });
  assert.equal(r2.body.expired.participants, 1);
  delete process.env.RETENTION_DAYS;
});

test('also reads the Vercel names NEXT_PUBLIC_SUPABASE_URL and GPT4o', async () => {
  const { config } = await import('../api/_lib/supabase.js');
  const { provider } = await import('../api/_lib/transcribe.js');
  const saved = { url: process.env.SUPABASE_URL, qr: process.env.QUICKROUTER_API_KEY };
  delete process.env.SUPABASE_URL; delete process.env.QUICKROUTER_API_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co/rest/v1/';
  process.env.GPT4o = 'sk-alias';
  try {
    assert.equal(config().url, 'https://example.supabase.co');
    assert.equal(provider(), 'openai');
  } finally {
    process.env.SUPABASE_URL = saved.url; process.env.QUICKROUTER_API_KEY = saved.qr;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.GPT4o;
  }
});

test('QuickRouter: the server sends the original audio to /v1/audio/transcriptions with the key and model', async () => {
  const pid = await consent('14+', 'zh');
  knobs.transcriptText = '我觉得有一点小错误的文字，更像是真人写的。';
  const { path, transcribe } = await record(pid, 'response', randomUUID(), { type: 'audio/mp4', lang: 'zh' });
  assert.equal(transcribe.body.status, 'completed');
  assert.equal(transcribe.body.text, knobs.transcriptText);
  const sent = knobs.lastTranscription;
  assert.equal(sent.auth, 'Bearer qr-test');
  assert.equal(sent.model, 'gpt-4o-mini-transcribe');
  assert.equal(sent.file, `recording.m4a`);
  assert.equal(sent.type, 'audio/mp4');
  assert.match(sent.prompt, /不要翻译/);
  const row = db.audio_files.find((a) => a.path === path);
  assert.deepEqual([row.transcription_provider, row.transcription_model, row.transcript_language], ['quickrouter', 'gpt-4o-mini-transcribe', 'zh']);
  assert.ok(objects.has(path), 'original audio kept in storage');
  assert.ok(!JSON.stringify(transcribe.body).includes('qr-test'), 'the key never reaches the browser');
  knobs.transcriptText = 'I think a person is behind the words.';
});

test('QuickRouter errors are stored in plain words: authentication and model availability', async () => {
  const pid = await consent();
  process.env.QUICKROUTER_API_KEY = 'qr-wrong';
  const bad = await record(pid, 'response', randomUUID());
  process.env.QUICKROUTER_API_KEY = 'qr-test';
  assert.equal(bad.transcribe.body.status, 'failed');
  assert.match(db.audio_files.find((a) => a.path === bad.path).transcription_error, /^401 authentication: Invalid token/);
  assert.ok(!('error' in bad.transcribe.body && /token/i.test(bad.transcribe.body.error)), 'details stay on the server');

  knobs.transcribeError = 'model';
  const missing = await record(pid, 'response', randomUUID());
  knobs.transcribeError = null;
  assert.match(db.audio_files.find((a) => a.path === missing.path).transcription_error, /^404 model unavailable: This model is currently unavailable/);

  // the answer can still be sent, and the archive shows the researcher why
  const rid = missing.path.split('/')[1].split('.')[0];
  const sent = await call(routes.submit, { body: { kind: 'response', id: rid, participant_id: pid, participant_group: '14+', question_id: 'q04', question_lang: 'en', method: 'voice', audio_path: missing.path } });
  assert.equal(sent.status, 200);
  const cookie = (await call(routes.admin, { url: '/api/admin?action=login', body: { password: process.env.ADMIN_PASSWORD } })).headers['set-cookie'].split(';')[0];
  const data = await call(routes.admin, { method: 'GET', url: `/api/admin?action=data&table=responses&participant_id=${pid}`, headers: { cookie } });
  const row = data.body.rows.find((r) => r.id === rid);
  assert.equal(row.transcription_status, 'failed');
  assert.match(row.transcription_detail.transcription_error, /model unavailable/);
  assert.equal(row.transcription_detail.transcription_provider, 'quickrouter');
});

test('QuickRouter base URL is accepted with or without /v1', () => {
  assert.equal(apiRoot('https://api.quickrouter.ai'), 'https://api.quickrouter.ai/v1');
  assert.equal(apiRoot('https://api.quickrouter.ai/'), 'https://api.quickrouter.ai/v1');
  assert.equal(apiRoot('https://api.quickrouter.ai/v1/'), 'https://api.quickrouter.ai/v1');
  assert.equal(apiRoot('https://api.quickrouter.ai/v1/audio/transcriptions'), 'https://api.quickrouter.ai/v1');
});

test('SiliconFlow (TRANSCRIPTION_API_KEY) is used first, with SenseVoice, and its tags are removed', async () => {
  const saved = { model: process.env.TRANSCRIPTION_MODEL };
  delete process.env.TRANSCRIPTION_MODEL;
  process.env.TRANSCRIPTION_API_KEY = 'qr-test';
  process.env.TRANSCRIPTION_BASE_URL = base; // the mock stands in; no /v1 given
  process.env.QUICKROUTER_API_KEY = 'qr-wrong'; // must not be used
  knobs.transcriptText = '<|zh|><|NEUTRAL|><|Speech|><|withitn|>我觉得机器也会害羞。';
  try {
    const pid = await consent('14+', 'zh');
    const { path, transcribe } = await record(pid, 'response', randomUUID(), { type: 'audio/mp4', lang: 'zh' });
    assert.equal(transcribe.body.status, 'completed');
    assert.equal(transcribe.body.text, '我觉得机器也会害羞。');
    assert.equal(knobs.lastTranscription.model, 'FunAudioLLM/SenseVoiceSmall');
    assert.equal(knobs.lastTranscription.auth, 'Bearer qr-test');
    const row = db.audio_files.find((a) => a.path === path);
    assert.equal(row.transcription_model, 'FunAudioLLM/SenseVoiceSmall');
    assert.equal(row.transcript_language, 'zh');
  } finally {
    delete process.env.TRANSCRIPTION_API_KEY; delete process.env.TRANSCRIPTION_BASE_URL;
    process.env.QUICKROUTER_API_KEY = 'qr-test';
    process.env.TRANSCRIPTION_MODEL = saved.model;
    knobs.transcriptText = 'I think a person is behind the words.';
  }
});

test('with TRANSCRIPTION_BASE_URL set but no key yet, recordings are not sent anywhere else', async () => {
  process.env.TRANSCRIPTION_BASE_URL = 'https://api.siliconflow.cn/v1';
  try {
    knobs.lastTranscription = null;
    const pid = await consent();
    const { transcribe } = await record(pid, 'response', randomUUID());
    assert.equal(transcribe.body.status, 'not_configured');
    assert.equal(knobs.lastTranscription, null, 'the QuickRouter fallback was not called');
    const h = await call(routes.health, { method: 'GET' });
    assert.equal(h.body.transcription, false);
  } finally {
    delete process.env.TRANSCRIPTION_BASE_URL;
  }
});

test('TRANSCRIPTION_BASE_URL on QuickRouter uses the QuickRouter key', async () => {
  const { service } = await import('../api/_lib/transcribe.js');
  process.env.TRANSCRIPTION_BASE_URL = 'https://api.quickrouter.ai';
  process.env.TRANSCRIPTION_API_KEY = 'sk-other';
  try {
    const svc = service();
    assert.equal(svc.name, 'quickrouter');
    assert.equal(svc.key, process.env.QUICKROUTER_API_KEY);
    assert.equal(svc.root, 'https://api.quickrouter.ai/v1');
  } finally {
    delete process.env.TRANSCRIPTION_BASE_URL; delete process.env.TRANSCRIPTION_API_KEY;
  }
});
