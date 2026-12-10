/**
 * POST /api/recording  — everything about one audio recording.
 *
 *  { action: 'upload-url', participant_id, record_kind, record_id, mime_type, size_bytes, duration_seconds }
 *      → { upload_url, path }   The browser then PUTs the file straight to
 *        Supabase Storage with that one-time URL, so large recordings never
 *        pass through a Vercel Function.
 *
 *  { action: 'transcribe', participant_id, path, interface_lang }
 *      → { status, text }       Checks the upload landed, then transcribes it.
 *        The machine's text is stored here, server-side, as the original.
 *
 *  { action: 'discard', participant_id, path }
 *      → { ok }                 "Delete and re-record": removes a recording
 *        that has not been submitted.
 */
import {
  select, upsert, update, remove, signedUploadUrl, objectInfo, removeObjects,
} from './_lib/supabase.js';
import {
  route, send, fail, isUuid, limit, ipKey, requireParticipant, LIMITS, AUDIO_TYPES, LANGS,
} from './_lib/http.js';
import { runTranscription } from './_lib/transcribe.js';

const KINDS = { response: 'responses', participant_question: 'participant_questions' };
const baseMime = (m) => String(m || '').split(';')[0].trim().toLowerCase();

async function ownedAudio(participantId, path) {
  if (typeof path !== 'string' || !path.startsWith(`${participantId}/`)) fail(400, 'bad_path');
  const rows = await select('audio_files', `path=eq.${encodeURIComponent(path)}&participant_id=eq.${participantId}&select=*`);
  if (!rows?.[0]) fail(404, 'recording_not_found');
  return rows[0];
}

async function isSubmitted(audio) {
  const rows = await select(KINDS[audio.record_kind], `id=eq.${audio.record_id}&select=id`);
  return rows.length > 0;
}

const actions = {
  async 'upload-url'(req, body) {
    const { participant_id: pid, record_kind: kind, record_id: rid, mime_type: mime, size_bytes: size, duration_seconds: dur } = body;
    await requireParticipant(pid);
    if (!KINDS[kind]) fail(400, 'bad_kind');
    if (!isUuid(rid)) fail(400, 'bad_record');
    const type = baseMime(mime);
    const ext = AUDIO_TYPES[type];
    if (!ext) fail(415, 'unsupported_audio', `Unsupported audio type: ${type}`);
    if (!Number.isFinite(size) || size <= 0) fail(400, 'bad_size');
    if (size > LIMITS.maxRecordingBytes) fail(413, 'recording_too_large');
    if (!Number.isFinite(dur) || dur < 0 || dur > LIMITS.maxRecordingSeconds + 5) fail(400, 'bad_duration');

    await limit(`upload:p:${pid}`, 30, 600);
    await limit(`upload:ip:${ipKey(req)}`, 400, 3600);

    const already = await select(KINDS[kind], `id=eq.${rid}&select=id`);
    if (already.length) fail(409, 'already_submitted');

    const path = `${pid}/${rid}.${ext}`;
    // A re-recording in another format replaces the earlier file.
    const earlier = await select('audio_files', `record_kind=eq.${kind}&record_id=eq.${rid}&select=path`);
    for (const row of earlier) {
      if (row.path !== path) {
        await removeObjects([row.path]);
        await remove('audio_files', `path=eq.${encodeURIComponent(row.path)}`);
      }
    }
    await upsert('audio_files', {
      path,
      participant_id: pid,
      record_kind: kind,
      record_id: rid,
      mime_type: type,
      size_bytes: Math.round(size),
      duration_seconds: Math.round(dur * 100) / 100,
      uploaded: false,
      transcription_status: 'pending',
      transcript_text: null,
      transcript_language: null,
      transcription_error: null,
      transcription_attempts: 0,
      updated_at: new Date().toISOString(),
    }, 'path');

    return { upload_url: await signedUploadUrl(path), path, mime_type: type };
  },

  async transcribe(req, body) {
    const { participant_id: pid, path, interface_lang: lang } = body;
    await requireParticipant(pid);
    const audio = await ownedAudio(pid, path);
    await limit(`transcribe:p:${pid}`, 20, 600);
    await limit(`transcribe:ip:${ipKey(req)}`, 300, 3600);

    const info = await objectInfo(path);
    if (!info) fail(409, 'upload_missing', 'The recording has not finished uploading.');
    if (info.size > LIMITS.maxRecordingBytes) fail(413, 'recording_too_large');
    if (!audio.uploaded || audio.size_bytes !== info.size) {
      await update('audio_files', `path=eq.${encodeURIComponent(path)}`, { uploaded: true, size_bytes: info.size });
    }
    if (audio.transcription_status === 'completed') {
      return { status: 'completed', text: audio.transcript_text };
    }
    const result = await runTranscription(audio, LANGS.includes(lang) ? lang : 'en');
    return { status: result.status, text: result.text };
  },

  async discard(req, body) {
    const { participant_id: pid, path } = body;
    await requireParticipant(pid);
    const audio = await ownedAudio(pid, path);
    if (await isSubmitted(audio)) fail(409, 'already_submitted');
    await removeObjects([path]);
    await remove('audio_files', `path=eq.${encodeURIComponent(path)}`);
    return { ok: true };
  },
};

export default route(['POST'], async (req, res, body) => {
  const act = actions[body.action];
  if (!act) fail(400, 'bad_action');
  send(res, 200, { ok: true, ...(await act(req, body)) });
});
