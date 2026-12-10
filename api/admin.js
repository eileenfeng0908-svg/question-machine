/**
 * /api/admin?action=…  — researcher only (see api/_lib/admin.js).
 *
 *  POST login { password }            GET  me
 *  POST logout
 *  GET  data   &table=responses|participant_questions|participants|dealt_questions [&filters]
 *  GET  export &table=… &format=csv|json [&filters]
 *  GET  audio  &path=… [&download=1]  → a 10-minute signed link
 *  POST retranscribe { path }
 *  POST delete-participant { participant_id, confirm: participant_id }
 */
import { select, signedDownloadUrl } from './_lib/supabase.js';
import { route, send, fail, limit, ipKey, isUuid } from './_lib/http.js';
import {
  adminConfigured, checkPassword, sessionCookie, clearCookie, requireAdmin, buildQuery, toCsv, deleteParticipants, TABLES,
} from './_lib/admin.js';
import { runTranscription } from './_lib/transcribe.js';

export default route(['GET', 'POST'], async (req, res, body) => {
  const params = new URL(req.url, 'http://x').searchParams;
  const action = params.get('action');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (action === 'login') {
    if (req.method !== 'POST') fail(405, 'method_not_allowed');
    if (!adminConfigured()) fail(503, 'admin_not_configured', 'Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel.');
    await limit(`admin-login:ip:${ipKey(req)}`, 8, 900);
    if (!checkPassword(body.password)) fail(401, 'wrong_password');
    res.setHeader('Set-Cookie', sessionCookie());
    return send(res, 200, { ok: true });
  }
  if (action === 'logout') {
    res.setHeader('Set-Cookie', clearCookie());
    return send(res, 200, { ok: true });
  }

  requireAdmin(req);

  switch (action) {
    case 'me':
      return send(res, 200, { ok: true });

    case 'data': {
      const table = params.get('table');
      const { rows, total } = await select(table, buildQuery(table, params), { count: true });
      // for the researcher: why a transcription failed, and which service/model was used
      const paths = rows.filter((r) => r.audio_path && !r.transcript_original).map((r) => r.audio_path);
      if (paths.length) {
        const info = await select('audio_files', `path=in.(${paths.map((p) => `"${p}"`).join(',')})&select=path,transcription_error,transcription_provider,transcription_model,transcription_attempts`);
        const by = new Map(info.map((a) => [a.path, a]));
        rows.forEach((r) => { const a = by.get(r.audio_path); if (a) r.transcription_detail = a; });
      }
      return send(res, 200, { ok: true, table, total, rows });
    }

    case 'export': {
      const table = params.get('table');
      const format = params.get('format') === 'csv' ? 'csv' : 'json';
      const rows = await select(table, buildQuery(table, params, { limitRows: 100000 }));
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const name = `human-perhaps_${table}_${stamp}.${format}`;
      res.statusCode = 200;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        return res.end(toCsv(table, rows));
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify({ table, exported_at: new Date().toISOString(), count: rows.length, rows }, null, 2));
    }

    case 'audio': {
      const path = params.get('path') || '';
      if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/i.test(path)) fail(400, 'bad_path');
      const url = await signedDownloadUrl(path, 600, params.get('download') === '1');
      return send(res, 200, { ok: true, url });
    }

    case 'retranscribe': {
      if (req.method !== 'POST') fail(405, 'method_not_allowed');
      const rows = await select('audio_files', `path=eq.${encodeURIComponent(body.path || '')}&select=*`);
      if (!rows[0]) fail(404, 'recording_not_found');
      const result = await runTranscription(rows[0], 'en');
      return send(res, 200, { ok: true, status: result.status, text: result.text, error: result.error });
    }

    case 'delete-participant': {
      if (req.method !== 'POST') fail(405, 'method_not_allowed');
      const id = body.participant_id;
      if (!isUuid(id) || body.confirm !== id) fail(400, 'confirm_mismatch');
      return send(res, 200, { ok: true, ...(await deleteParticipants([id])) });
    }

    case 'tables':
      return send(res, 200, { ok: true, tables: TABLES });

    default:
      fail(400, 'bad_action');
  }
});
