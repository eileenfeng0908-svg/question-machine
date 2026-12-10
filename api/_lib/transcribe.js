/**
 * Speech-to-text for a stored recording (English and Mandarin Chinese).
 *
 * Provider: OpenAI's transcription API (default model gpt-4o-transcribe;
 * whisper-1 also works). The recording is read from the private bucket by
 * the server and sent to OpenAI; the API key never leaves the server.
 * Nothing is translated: the text comes back in the language spoken.
 *
 * Returns { status: 'completed' | 'failed' | 'not_configured', text, language, error }.
 */
import { download, update } from './supabase.js';
import { detectLang } from './http.js';

/** The OpenAI key; GPT4o is the name used in this project's Vercel settings. */
const openaiKey = () => (process.env.OPENAI_API_KEY || process.env.GPT4o || '').trim();
export const provider = () => (openaiKey() ? 'openai' : null);
export const model = () => process.env.TRANSCRIPTION_MODEL || 'gpt-4o-transcribe';

const EXT_FOR_OPENAI = { webm: 'webm', ogg: 'ogg', m4a: 'm4a', aac: 'm4a', mp3: 'mp3', wav: 'wav' };

export async function transcribe({ path, mimeType, interfaceLang }) {
  if (!provider()) {
    return { status: 'not_configured', text: null, language: null, error: 'OPENAI_API_KEY is not set' };
  }
  try {
    const bytes = await download(path);
    const ext = path.split('.').pop();
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: mimeType }), `recording.${EXT_FOR_OPENAI[ext] ?? ext}`);
    form.append('model', model());
    form.append('response_format', 'json');
    // Context only — it does not force a language. Participants may answer
    // in English, Mandarin or both, and are transcribed as spoken.
    form.append('prompt', interfaceLang === 'zh'
      ? '以下是参观者用普通话或英语说出的回答，按原话逐字转写，不要翻译。'
      : 'A visitor’s spoken answer, in English or Mandarin Chinese. Transcribe it verbatim, without translating.');

    const res = await fetch(`${process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey()}` },
      body: form,
      signal: AbortSignal.timeout(50_000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { status: 'failed', text: null, language: null, error: `${res.status} ${body?.error?.message ?? ''}`.trim().slice(0, 300) };
    }
    const out = (body.text ?? '').trim();
    return { status: 'completed', text: out, language: body.language ?? detectLang(out), error: null };
  } catch (err) {
    return { status: 'failed', text: null, language: null, error: String(err?.message ?? err).slice(0, 300) };
  }
}

const TABLE_FOR = { response: 'responses', participant_question: 'participant_questions' };

/** Copy a finished transcription onto an answer that was submitted before it finished. */
async function backfill(audio, result) {
  await update(TABLE_FOR[audio.record_kind], `audio_path=eq.${encodeURIComponent(audio.path)}&transcript_original=is.null`, {
    transcript_original: result.text,
    transcription_status: result.status,
  });
}

/** Transcribe a stored recording and keep the result (also on an answer already submitted). */
export async function runTranscription(audio, interfaceLang) {
  await update('audio_files', `path=eq.${encodeURIComponent(audio.path)}`, {
    transcription_status: 'processing',
    transcription_attempts: (audio.transcription_attempts ?? 0) + 1,
    updated_at: new Date().toISOString(),
  });
  const result = await transcribe({ path: audio.path, mimeType: audio.mime_type, interfaceLang });
  await update('audio_files', `path=eq.${encodeURIComponent(audio.path)}`, {
    transcription_status: result.status,
    transcript_text: result.text,
    transcript_language: result.language,
    transcription_provider: provider(),
    transcription_model: provider() ? model() : null,
    transcription_error: result.error,
    updated_at: new Date().toISOString(),
  });
  await backfill(audio, result);
  return result;
}

