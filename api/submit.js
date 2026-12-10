/**
 * POST /api/submit — store an answer or a participant's own question.
 *
 *  { kind: 'response', id, participant_id, participant_group, question_id,
 *    question_lang, method: 'voice' | 'text', audio_path?, transcript_corrected?,
 *    written? }
 *
 *  { kind: 'participant_question', id, participant_id, participant_group?,
 *    interface_lang, method, audio_path?, transcript_corrected?, written? }
 *
 * The server fills in what the browser should not be trusted with: the
 * question's exact text, the machine transcription and its status, the
 * recording's type and length, and the consent record. `id` is made in the
 * browser when the answer is begun, so submitting twice stores it once.
 */
import { insert, select, isDuplicate, objectInfo } from './_lib/supabase.js';
import {
  route, send, fail, isUuid, limit, ipKey, requireParticipant, text, detectLang, LIMITS, GROUPS, LANGS,
} from './_lib/http.js';
import { QUESTIONS, questionText } from '../data/questions.js';

const TABLE = { response: 'responses', participant_question: 'participant_questions' };

async function voiceFields(body, kind, id, pid) {
  const path = body.audio_path;
  if (typeof path !== 'string') fail(400, 'missing_audio');
  const rows = await select('audio_files', `path=eq.${encodeURIComponent(path)}&select=*`);
  const audio = rows?.[0];
  if (!audio || audio.participant_id !== pid || audio.record_kind !== kind || audio.record_id !== id) {
    fail(400, 'audio_mismatch', 'The recording does not belong to this answer.');
  }
  const info = await objectInfo(path);
  if (!info) fail(409, 'upload_missing', 'The recording has not finished uploading.');
  const corrected = text(body.transcript_corrected, LIMITS.maxTranscript);
  return {
    audio_path: path,
    audio_mime_type: audio.mime_type,
    duration_seconds: audio.duration_seconds,
    transcript_original: audio.transcript_text,
    transcript_corrected: corrected,
    transcription_status: audio.transcription_status,
    lang: detectLang(corrected ?? audio.transcript_text ?? ''),
  };
}

export default route(['POST'], async (req, res, body) => {
  const { kind, id, participant_id: pid, method } = body;
  if (!TABLE[kind]) fail(400, 'bad_kind');
  if (!isUuid(id)) fail(400, 'bad_id');
  if (!['voice', 'text'].includes(method)) fail(400, 'bad_method');
  const participant = await requireParticipant(pid);

  await limit(`submit:p:${pid}`, 40, 600);
  await limit(`submit:ip:${ipKey(req)}`, 400, 3600);

  let row;
  if (kind === 'response') {
    const { participant_group: group, question_id: qid, question_lang: qlang } = body;
    if (!GROUPS.includes(group)) fail(400, 'bad_group');
    if (!QUESTIONS[qid]) fail(400, 'bad_question');
    if (!LANGS.includes(qlang)) fail(400, 'bad_lang');
    row = {
      id,
      participant_id: pid,
      participant_group: group,
      question_id: qid,
      question_text: questionText(qid, qlang),
      question_lang: qlang,
      response_method: method,
    };
    if (method === 'voice') {
      const v = await voiceFields(body, kind, id, pid);
      Object.assign(row, {
        audio_path: v.audio_path, audio_mime_type: v.audio_mime_type, duration_seconds: v.duration_seconds,
        transcript_original: v.transcript_original, transcript_corrected: v.transcript_corrected,
        transcription_status: v.transcription_status, response_lang: v.lang,
      });
    } else {
      const written = text(body.written, LIMITS.maxWrittenResponse);
      if (!written || !written.trim()) fail(400, 'empty');
      Object.assign(row, { written_response: written, transcription_status: 'not_applicable', response_lang: detectLang(written) });
    }
  } else {
    const { participant_group: group, interface_lang: ilang } = body;
    if (group != null && !GROUPS.includes(group)) fail(400, 'bad_group');
    if (!LANGS.includes(ilang)) fail(400, 'bad_lang');
    row = {
      id,
      participant_id: pid,
      participant_group: group ?? null,
      interface_lang: ilang,
      submission_method: method,
    };
    if (method === 'voice') {
      const v = await voiceFields(body, kind, id, pid);
      Object.assign(row, {
        audio_path: v.audio_path, audio_mime_type: v.audio_mime_type, duration_seconds: v.duration_seconds,
        transcript_original: v.transcript_original, transcript_corrected: v.transcript_corrected,
        transcription_status: v.transcription_status, question_lang: v.lang,
      });
    } else {
      const written = text(body.written, LIMITS.maxWrittenQuestion);
      if (!written || !written.trim()) fail(400, 'empty');
      Object.assign(row, { written_question: written, transcription_status: 'not_applicable', question_lang: detectLang(written) });
    }
  }

  row.consent_given = true;
  row.consent_version = participant.consent_version;

  try {
    const saved = await insert(TABLE[kind], row);
    send(res, 200, { ok: true, id: saved.id, submitted_at: saved.submitted_at });
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    // Submitted already (a double tap, or a retry after a lost reply): that is a success.
    const existing = await select(TABLE[kind], `id=eq.${id}&select=id,participant_id,submitted_at`);
    if (existing?.[0]?.participant_id !== pid) fail(409, 'id_taken');
    send(res, 200, { ok: true, id, submitted_at: existing[0].submitted_at, duplicate: true });
  }
});
