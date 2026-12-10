/**
 * Speech-to-text for a stored recording (English and Mandarin Chinese).
 *
 * Provider: any OpenAI-compatible audio transcription endpoint,
 * POST {base}/v1/audio/transcriptions. In use: SiliconFlow (硅基流动) with
 * FunAudioLLM/SenseVoiceSmall —
 *   TRANSCRIPTION_API_KEY, TRANSCRIPTION_BASE_URL, TRANSCRIPTION_MODEL.
 * Older settings still work when TRANSCRIPTION_API_KEY is empty:
 * QUICKROUTER_API_KEY / QUICKROUTER_BASE_URL, then OPENAI_API_KEY.
 *
 * The server reads the original recording from the private bucket and sends
 * it; the API key never reaches the browser. Nothing is translated: the text
 * comes back in the language spoken. The original audio stays in storage.
 *
 * Returns { status: 'completed' | 'failed' | 'not_configured', text, language, error }.
 */
import { download, update } from './supabase.js';
import { detectLang } from './http.js';

const env = (name) => (process.env[name] || '').trim();

/** "https://host" or "https://host/v1/" → "https://host/v1" (the API's versioned root). */
export function apiRoot(base) {
  const b = base.replace(/\/+$/, '').replace(/\/audio\/transcriptions$/, '');
  return /\/v\d+$/.test(b) ? b : `${b}/v1`;
}

/** Which service to use, from the environment; null when none is set up. */
export function service() {
  // Once TRANSCRIPTION_* is chosen, recordings go to that service only (the
  // one named in the consent text) — never to an older fallback.
  // Pointing TRANSCRIPTION_BASE_URL at QuickRouter uses the QuickRouter key.
  const quick = /quickrouter/i.test(env('TRANSCRIPTION_BASE_URL'));
  const key = quick ? env('QUICKROUTER_API_KEY') : env('TRANSCRIPTION_API_KEY');
  if (env('TRANSCRIPTION_BASE_URL') && !key) return null;
  if (key) {
    const root = apiRoot(env('TRANSCRIPTION_BASE_URL') || 'https://api.siliconflow.cn/v1');
    return {
      name: quick ? 'quickrouter' : /siliconflow/i.test(root) ? 'siliconflow' : new URL(root).hostname,
      key,
      root,
      model: env('TRANSCRIPTION_MODEL') || 'FunAudioLLM/SenseVoiceSmall',
    };
  }
  if (env('QUICKROUTER_API_KEY')) {
    return {
      name: 'quickrouter',
      key: env('QUICKROUTER_API_KEY'),
      root: apiRoot(env('QUICKROUTER_BASE_URL') || 'https://api.quickrouter.ai'),
      model: env('TRANSCRIPTION_MODEL') || 'gpt-4o-mini-transcribe',
    };
  }
  const openai = env('OPENAI_API_KEY') || env('GPT4o');
  if (openai) {
    return {
      name: 'openai',
      key: openai,
      root: apiRoot(env('OPENAI_BASE_URL') || 'https://api.openai.com/v1'),
      model: env('TRANSCRIPTION_MODEL') || 'gpt-4o-transcribe',
    };
  }
  return null;
}
export const provider = () => service()?.name ?? null;
export const model = () => service()?.model ?? null;

const EXT_FOR_API = { webm: 'webm', ogg: 'ogg', m4a: 'm4a', aac: 'm4a', mp3: 'mp3', wav: 'wav' };

/** A short, readable reason, kept with the recording for the researcher. */
function explain(status, body, raw) {
  const msg = body?.error?.message || body?.message || (typeof raw === 'string' ? raw.slice(0, 120) : '');
  const kind = status === 401 || status === 403 ? 'authentication'
    : status === 404 && /model|channel/i.test(msg) ? 'model unavailable'
    : status === 404 ? 'endpoint not found'
    : status === 429 ? 'rate limit or quota'
    : status >= 500 ? 'service error'
    : 'request rejected';
  return `${status} ${kind}: ${msg}`.trim().slice(0, 300);
}

/**
 * SenseVoice can mark its output with tags such as <|zh|><|NEUTRAL|><|Speech|>.
 * Those are labels, not words, so they are removed; the words are untouched.
 */
export const cleanTags = (text) => text.replace(/<\|[^|<>]{1,24}\|>/g, '').replace(/[ \t]{2,}/g, ' ').trim();

export async function transcribe({ path, mimeType, interfaceLang }) {
  const svc = service();
  if (!svc) {
    return { status: 'not_configured', text: null, language: null, error: 'TRANSCRIPTION_API_KEY is not set' };
  }
  try {
    const bytes = await download(path);
    const ext = path.split('.').pop();
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: mimeType }), `recording.${EXT_FOR_API[ext] ?? ext}`);
    form.append('model', svc.model);
    form.append('response_format', 'json');
    // Context only — it does not force a language. Participants may answer
    // in English, Mandarin or both, and are transcribed as spoken.
    form.append('prompt', interfaceLang === 'zh'
      ? '以下是参观者用普通话或英语说出的回答，按原话逐字转写，不要翻译。'
      : 'A visitor’s spoken answer, in English or Mandarin Chinese. Transcribe it verbatim, without translating.');

    const res = await fetch(`${svc.root}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${svc.key}` },
      body: form,
      signal: AbortSignal.timeout(50_000),
    });
    const raw = await res.text();
    let body = null;
    try { body = JSON.parse(raw); } catch { /* not JSON */ }
    if (!res.ok) return { status: 'failed', text: null, language: null, error: explain(res.status, body, raw) };
    if (typeof body?.text !== 'string') {
      return { status: 'failed', text: null, language: null, error: `${res.status} unexpected response: ${raw.slice(0, 120)}` };
    }
    const out = cleanTags(body.text);
    return { status: 'completed', text: out, language: body.language ?? detectLang(out), error: null };
  } catch (err) {
    const timeout = err?.name === 'TimeoutError';
    return { status: 'failed', text: null, language: null, error: timeout ? 'timeout: no answer from the transcription service in 50 s' : String(err?.message ?? err).slice(0, 300) };
  }
}

const TABLE_FOR = { response: 'responses', participant_question: 'participant_questions' };

/** Copy a finished transcription onto an answer that was submitted before it finished. */
async function backfill(audio, result) {
  const table = TABLE_FOR[audio.record_kind];
  const where = `audio_path=eq.${encodeURIComponent(audio.path)}&transcript_original=is.null`;
  // No correction was sent, so the transcript is the only clue to the language spoken.
  if (result.text) {
    await update(table, `${where}&transcript_corrected=is.null`, {
      [table === 'responses' ? 'response_lang' : 'question_lang']: detectLang(result.text),
    });
  }
  await update(table, where, {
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
    transcription_model: model(),
    transcription_error: result.error,
    updated_at: new Date().toISOString(),
  });
  await backfill(audio, result);
  return result;
}

