/**
 * GET /api/cron — run daily by Vercel Cron (see vercel.json).
 *
 * 1. Removes recordings that were never submitted (re-recorded or
 *    abandoned) once they are a day old, so unsent audio is not kept.
 * 2. If RETENTION_DAYS is set (e.g. 365), deletes every participant whose
 *    consent is older than that, with all their answers, questions and
 *    recordings, and visit-log rows older than that. Unset or 0 = keep.
 *
 * Vercel calls it with "Authorization: Bearer $CRON_SECRET".
 */
import { select, remove, removeObjects } from './_lib/supabase.js';
import { route, send, fail } from './_lib/http.js';
import { deleteParticipants } from './_lib/admin.js';

export default route(['GET'], async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) fail(401, 'unauthorised');

  // 1. unsubmitted recordings older than a day
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const old = await select('audio_files', `created_at=lt.${dayAgo}&select=path,record_kind,record_id&limit=1000`);
  const responseIds = old.filter((a) => a.record_kind === 'response').map((a) => a.record_id);
  const questionIds = old.filter((a) => a.record_kind === 'participant_question').map((a) => a.record_id);
  const kept = new Set([
    ...(responseIds.length ? await select('responses', `id=in.(${responseIds.join(',')})&select=id`) : []),
    ...(questionIds.length ? await select('participant_questions', `id=in.(${questionIds.join(',')})&select=id`) : []),
  ].map((r) => r.id));
  const orphans = old.filter((a) => !kept.has(a.record_id)).map((a) => a.path);
  if (orphans.length) {
    await removeObjects(orphans);
    await remove('audio_files', `path=in.(${orphans.map((p) => `"${p}"`).join(',')})`);
  }

  // 2. retention
  const days = Number(process.env.RETENTION_DAYS || 0);
  let expired = { participants: 0, files: 0 };
  if (days > 0) {
    const cutoff = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
    const ids = (await select('participants', `consented_at=lt.${cutoff}&select=id&limit=1000`)).map((p) => p.id);
    expired = await deleteParticipants(ids);
    await remove('dealt_questions', `created_at=lt.${cutoff}`);
    await remove('typed_questions', `created_at=lt.${cutoff}`);
  }

  send(res, 200, { ok: true, orphan_recordings_removed: orphans.length, retention_days: days || null, expired });
});
