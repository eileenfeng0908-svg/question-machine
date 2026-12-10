/**
 * The answering desk under a question (and under "your own question").
 *
 *   Speak … → consent (once per visit) → microphone → record / pause / stop
 *            → listen back → upload to private storage → automatic
 *            transcription → the participant corrects it
 *   Write … → consent → a sheet of writing paper (draft kept for this tab)
 *   Submit  → read it over → Send → stored → onSubmitted()
 *
 * The microphone is never touched before consent and before the visitor
 * presses the record key. Nothing says "kept" until the server has stored it.
 */
import { STRINGS } from './i18n.js';
import { post, health, uploadRecording, ApiError } from './api.js';
import { participant, declined, requireConsent, shortCode, forgetParticipant } from './participant.js';
import { Recorder, recordingSupport, canPause, micError, clock } from './recorder.js';

const DRAFT = (key) => `human-perhaps:draft:${key}`;
const loadDraft = (key) => { try { return JSON.parse(sessionStorage.getItem(DRAFT(key))) ?? {}; } catch { return {}; } };
const saveDraft = (key, d) => { try { sessionStorage.setItem(DRAFT(key), JSON.stringify(d)); } catch { /* ignore */ } };
const dropDraft = (key) => { try { sessionStorage.removeItem(DRAFT(key)); } catch { /* ignore */ } };

const TEMPLATE = `
  <div class="answer-methods" role="group">
    <button type="button" class="method" data-method="voice" aria-pressed="false">
      <svg class="method-icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>
      <span data-t="speak"></span>
    </button>
    <span class="method-sep" aria-hidden="true">·</span>
    <button type="button" class="method" data-method="text" aria-pressed="false">
      <svg class="method-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16l1-4 8.5-8.5 3 3L8 15z M12 5l3 3"/></svg>
      <span data-t="write"></span>
    </button>
  </div>

  <p class="answer-note" data-role="note" hidden></p>

  <div class="voice-panel" hidden>
    <div class="rec-row">
      <button type="button" class="rec-key" data-act="record"><span class="rec-dot" aria-hidden="true"></span></button>
      <div class="rec-meta">
        <span class="rec-clock">00:00</span>
        <span class="rec-status" role="status" aria-live="polite"></span>
      </div>
      <button type="button" class="quiet-button rec-pause" data-act="pause" hidden></button>
    </div>
    <canvas class="rec-wave" aria-hidden="true"></canvas>
    <div class="rec-playback" hidden>
      <audio controls preload="metadata"></audio>
      <button type="button" class="quiet-button" data-act="rerecord" data-t="rerecord"></button>
    </div>
    <div class="rec-problem" hidden>
      <p class="rec-problem-text" role="alert"></p>
      <button type="button" class="quiet-button" data-act="retry-upload" data-t="retry"></button>
    </div>
    <div class="transcript" hidden>
      <p class="transcript-status" role="status" aria-live="polite"></p>
      <button type="button" class="quiet-button" data-act="retry-transcribe" data-t="retry" hidden></button>
      <label class="paper-label" data-t="transcriptLabel" hidden></label>
      <textarea class="paper paper-short transcript-text" rows="4" hidden spellcheck="false"></textarea>
    </div>
  </div>

  <div class="text-panel" hidden>
    <label class="paper-label" data-t="writeLabel"></label>
    <textarea class="paper written-text" rows="8" spellcheck="false"></textarea>
    <p class="draft-note" data-t="draftKept"></p>
  </div>

  <div class="review" hidden>
    <p class="review-lead" data-t="reviewLead"></p>
    <div class="review-body"></div>
    <div class="review-actions">
      <button type="button" class="ink-button" data-act="send" data-t="send"></button>
      <button type="button" class="quiet-button" data-act="edit" data-t="edit"></button>
    </div>
  </div>

  <div class="submit-row">
    <button type="button" class="ink-button" data-act="submit" data-t="submit"></button>
    <p class="submit-status" role="status" aria-live="polite"></p>
  </div>
  <p class="visit-code" hidden></p>`;

/**
 * @param {HTMLElement} host
 * @param {object} o
 *   kind: 'response' | 'participant_question'
 *   draftKey: string (one draft per question / per "own question")
 *   lang: () => 'en' | 'zh'
 *   group: () => '3-7' | '8-13' | '14+' | null
 *   questionId?: string
 *   initialText?: string, initialMethod?: 'text' | 'voice'
 *   beforeRecord?: () => void   (stops the question audio)
 *   onSubmitted: (kind) => void
 */
export function mountAnswer(host, o) {
  host.innerHTML = TEMPLATE;
  host.classList.add('answer');
  const $ = (sel) => host.querySelector(sel);
  const S = () => STRINGS[o.lang()].answer;
  const own = o.kind === 'participant_question';

  const draft = loadDraft(o.draftKey);
  draft.recordId ??= crypto.randomUUID();
  if (o.initialText) { draft.written = o.initialText; draft.method = 'text'; }
  saveDraft(o.draftKey, draft);

  const st = {
    method: null,
    rec: 'idle',          // idle | asking | recording | paused | recorded
    recMsg: 'idle',
    upload: 'none',       // none | uploading | done | failed
    tr: 'none',           // none | working | completed | failed | not_configured
    path: null,
    blobUrl: null,
    audio: null,          // { blob, mimeType, duration }
    sending: false,
    submitMsg: '',
    reviewing: false,
  };
  let recorder = null;
  let alive = true;

  /* ----- text ----- */
  function relabel() {
    const s = S();
    host.querySelectorAll('[data-t]').forEach((el) => {
      const k = el.dataset.t;
      const map = {
        speak: own ? s.speakQuestion : s.speakAnswer,
        write: own ? s.writeQuestion : s.writeAnswer,
        writeLabel: own ? s.writeLabelQuestion : s.writeLabel,
      };
      el.textContent = map[k] ?? s[k] ?? '';
    });
    $('.written-text').placeholder = s.writePlaceholder;
    $('.transcript-text').setAttribute('aria-label', s.transcriptLabel);
    $('.written-text').setAttribute('aria-label', own ? s.writeLabelQuestion : s.writeLabel);
    update();
  }

  /* ----- drawing the state ----- */
  function update() {
    const s = S();
    host.querySelectorAll('[data-method]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.method === st.method)));
    $('.voice-panel').hidden = st.method !== 'voice' || st.reviewing;
    $('.text-panel').hidden = st.method !== 'text' || st.reviewing;
    $('.review').hidden = !st.reviewing;
    $('.submit-row').hidden = !st.method || st.reviewing;
    host.classList.toggle('is-reviewing', st.reviewing);

    // record key
    const key = $('.rec-key');
    const live = st.rec === 'recording' || st.rec === 'paused';
    key.classList.toggle('is-live', live);
    key.classList.toggle('is-recording', st.rec === 'recording');
    key.setAttribute('aria-label', live ? s.stopRecording : s.record);
    key.disabled = st.rec === 'asking' || st.rec === 'recorded';
    $('.rec-pause').hidden = !live || !canPause();
    $('.rec-pause').textContent = st.rec === 'paused' ? s.resume : s.pause;
    $('.rec-status').textContent = s[st.recMsg] ?? '';
    $('.rec-wave').hidden = st.rec === 'recorded';
    $('.rec-clock').hidden = st.rec === 'idle' || st.rec === 'asking';

    $('.rec-playback').hidden = st.rec !== 'recorded';
    $('.rec-problem').hidden = st.upload !== 'failed';
    $('.rec-problem-text').textContent = st.upload === 'failed' ? s.uploadFailed : '';

    // transcript
    const showTr = st.rec === 'recorded' && st.upload !== 'failed';
    $('.transcript').hidden = !showTr;
    const trMsg = { uploading: s.uploading, working: s.transcribing, failed: s.transcribeFailed, not_configured: s.transcribeOff }[
      st.upload === 'uploading' ? 'uploading' : st.tr] ?? '';
    $('.transcript-status').textContent = trMsg;
    $('.transcript-status').classList.toggle('is-working', st.upload === 'uploading' || st.tr === 'working');
    $('[data-act="retry-transcribe"]').hidden = st.tr !== 'failed';
    const hasText = st.tr === 'completed';
    $('.transcript .paper-label').hidden = !hasText;
    $('.transcript-text').hidden = !hasText;

    // submit
    const submit = $('[data-act="submit"]');
    const voiceBusy = st.method === 'voice' && (st.upload === 'uploading' || st.tr === 'working' || st.rec === 'recording' || st.rec === 'paused');
    submit.disabled = st.sending || voiceBusy;
    $('.submit-status').textContent = st.submitMsg ? s[st.submitMsg] ?? st.submitMsg : '';
    $('[data-act="send"]').disabled = st.sending;
    $('[data-act="send"]').textContent = st.sending ? s.sending : s.send;

    const p = participant();
    $('.visit-code').hidden = !p;
    if (p) $('.visit-code').textContent = s.code(shortCode(p.id));
  }

  function note(key, { action } = {}) {
    const el = $('[data-role="note"]');
    el.hidden = !key;
    el.innerHTML = '';
    if (!key) return;
    el.append(document.createTextNode(S()[key]));
    if (action) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'quiet-button', textContent: S()[action.label] });
      b.addEventListener('click', action.run);
      el.append(' ', b);
    }
  }

  /** The server has no consent on record for this visit any more: start over politely. */
  function consentLost(err) {
    if (!(err instanceof ApiError) || err.code !== 'no_consent') return false;
    forgetParticipant();
    const method = st.method;
    Object.assign(st, { method: null, reviewing: false, sending: false, rec: 'idle', recMsg: 'idle', upload: 'none', tr: 'none', path: null, submitMsg: '' });
    update();
    if (method) choose(method);
    return true;
  }

  /* ----- choosing how to answer ----- */
  async function choose(method) {
    if (st.reviewing || st.method === method) return;
    if (st.rec === 'recording' || st.rec === 'paused') return; // finish the recording first
    const p = await requireConsent({ lang: o.lang(), group: o.group() });
    if (!alive) return;
    if (!p) { showDeclined(); return; }
    note(null);
    st.method = method;
    draft.method = method;
    saveDraft(o.draftKey, draft);
    st.submitMsg = '';
    update();
    if (method === 'text') {
      const ta = $('.written-text');
      ta.value = draft.written ?? '';
      ta.focus({ preventScroll: true });
    } else {
      $('.rec-key').focus({ preventScroll: true });
      recorderFor().draw?.();
    }
  }

  function showDeclined() {
    st.method = null;
    update();
    note('declined', { action: { label: 'reconsider', run: () => { note(null); choose('text'); } } });
  }

  /* ----- recording ----- */
  function recorderFor() {
    recorder ??= new Recorder({
      canvas: $('.rec-wave'),
      onTick: (secs) => { $('.rec-clock').textContent = clock(secs); },
      onAutoStop: () => stopRecording('maxReached'),
    });
    return recorder;
  }

  async function startRecording() {
    const support = recordingSupport();
    if (support !== 'ok') { st.recMsg = support === 'insecure' ? 'micInsecure' : 'micUnsupported'; update(); return; }
    o.beforeRecord?.();
    st.rec = 'asking';
    st.recMsg = 'asking';
    update();
    try {
      await recorderFor().start();
      st.rec = 'recording';
      st.recMsg = 'recording';
    } catch (err) {
      recorder?.release();
      st.rec = 'idle';
      st.recMsg = { denied: 'micDenied', missing: 'micMissing', busy: 'micBusy' }[micError(err)] ?? 'micFailed';
    }
    update();
  }

  async function stopRecording(msg = 'recorded') {
    if (st.rec !== 'recording' && st.rec !== 'paused') return;
    const result = await recorder.stop();
    recorder = null;
    st.audio = result;
    st.rec = 'recorded';
    st.recMsg = msg;
    if (st.blobUrl) URL.revokeObjectURL(st.blobUrl);
    st.blobUrl = URL.createObjectURL(result.blob);
    $('.rec-playback audio').src = st.blobUrl;
    $('.rec-clock').textContent = clock(result.duration);
    update();
    upload();
  }

  function togglePause() {
    if (st.rec === 'recording') { recorder.pause(); st.rec = 'paused'; st.recMsg = 'paused'; }
    else if (st.rec === 'paused') { recorder.resume(); st.rec = 'recording'; st.recMsg = 'recording'; }
    update();
  }

  async function upload() {
    const p = participant();
    if (!p || !st.audio) return;
    st.upload = 'uploading';
    st.tr = 'none';
    update();
    try {
      const { upload_url: url, path, mime_type: mime } = await post('/api/recording', {
        action: 'upload-url',
        participant_id: p.id,
        record_kind: o.kind,
        record_id: draft.recordId,
        mime_type: st.audio.mimeType,
        size_bytes: st.audio.blob.size,
        duration_seconds: st.audio.duration,
      });
      await uploadRecording(url, st.audio.blob, mime);
      st.path = path;
      st.upload = 'done';
    } catch (err) {
      console.warn('[upload]', err);
      if (consentLost(err)) return;
      st.upload = 'failed';
      update();
      return;
    }
    update();
    transcribe();
  }

  async function transcribe() {
    const p = participant();
    if (!p || !st.path) return;
    st.tr = 'working';
    update();
    try {
      const r = await post('/api/recording', { action: 'transcribe', participant_id: p.id, path: st.path, interface_lang: o.lang() });
      st.tr = r.status;
      if (r.status === 'completed') $('.transcript-text').value = r.text ?? '';
    } catch (err) {
      console.warn('[transcribe]', err);
      if (err instanceof ApiError && err.code === 'upload_missing') { st.upload = 'failed'; st.tr = 'none'; }
      else st.tr = 'failed';
    }
    update();
  }

  async function rerecord() {
    const p = participant();
    const path = st.path;
    if (st.blobUrl) URL.revokeObjectURL(st.blobUrl);
    Object.assign(st, { rec: 'idle', recMsg: 'idle', upload: 'none', tr: 'none', path: null, blobUrl: null, audio: null, submitMsg: '' });
    $('.rec-playback audio').removeAttribute('src');
    $('.transcript-text').value = '';
    $('.rec-clock').textContent = '00:00';
    update();
    recorderFor().drawFlat();
    if (p && path) post('/api/recording', { action: 'discard', participant_id: p.id, path }).catch(() => {});
  }

  /* ----- review and send ----- */
  function review() {
    const s = S();
    if (st.method === 'text') {
      const text = $('.written-text').value;
      if (!text.trim()) { st.submitMsg = 'needAnswer'; update(); return; }
    } else {
      if (st.rec !== 'recorded') { st.submitMsg = 'needRecording'; update(); return; }
      if (st.upload !== 'done') { st.submitMsg = st.upload === 'failed' ? 'uploadFailed' : 'waitUpload'; update(); return; }
    }
    const body = $('.review-body');
    body.innerHTML = '';
    if (st.method === 'text') {
      body.append(Object.assign(document.createElement('div'), { className: 'review-text', textContent: $('.written-text').value }));
    } else {
      body.append(Object.assign(document.createElement('p'), { className: 'paper-label', textContent: s.reviewRecording }));
      const a = Object.assign(document.createElement('audio'), { controls: true, src: st.blobUrl });
      body.append(a);
      const t = $('.transcript-text').value;
      if (st.tr === 'completed' && t.trim()) {
        body.append(Object.assign(document.createElement('p'), { className: 'paper-label', textContent: s.reviewTranscript }));
        body.append(Object.assign(document.createElement('div'), { className: 'review-text', textContent: t }));
      }
    }
    st.reviewing = true;
    st.submitMsg = '';
    update();
    $('[data-act="send"]').focus({ preventScroll: true });
  }

  async function send() {
    const p = participant();
    if (!p || st.sending) return;
    st.sending = true;
    st.submitMsg = '';
    update();
    const payload = {
      kind: o.kind,
      id: draft.recordId,
      participant_id: p.id,
      participant_group: o.group(),
      method: st.method,
    };
    if (o.kind === 'response') Object.assign(payload, { question_id: o.questionId, question_lang: o.lang() });
    else payload.interface_lang = o.lang();
    if (st.method === 'text') payload.written = $('.written-text').value;
    else {
      payload.audio_path = st.path;
      payload.transcript_corrected = st.tr === 'completed' ? $('.transcript-text').value : null;
    }
    try {
      await post('/api/submit', payload);
      dropDraft(o.draftKey);
      st.sending = false;
      alive = false;
      o.onSubmitted(o.kind);
    } catch (err) {
      console.warn('[submit]', err);
      if (consentLost(err)) return;
      st.sending = false;
      st.submitMsg = 'sendFailed';
      st.reviewing = false;
      update();
    }
  }

  /* ----- wiring ----- */
  host.addEventListener('click', (e) => {
    const m = e.target.closest('[data-method]');
    if (m) { choose(m.dataset.method); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    switch (act) {
      case 'record':
        if (st.rec === 'idle') startRecording();
        else if (st.rec === 'recording' || st.rec === 'paused') stopRecording();
        break;
      case 'pause': togglePause(); break;
      case 'rerecord': rerecord(); break;
      case 'retry-upload': upload(); break;
      case 'retry-transcribe': transcribe(); break;
      case 'submit': review(); break;
      case 'send': send(); break;
      case 'edit': st.reviewing = false; update(); break;
      default:
    }
  });
  let saveTimer = null;
  $('.written-text').addEventListener('input', (e) => {
    draft.written = e.target.value;
    if (st.submitMsg) { st.submitMsg = ''; update(); }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveDraft(o.draftKey, draft), 300);
  });

  relabel();

  // Is the archive open yet? (server configured)
  health().then((h) => {
    if (!alive) return;
    if (!h.storage) {
      host.querySelector('.answer-methods').hidden = true;
      note('closed');
      return;
    }
    if (declined() && !participant()) showDeclined();
    else if (o.initialMethod) choose(o.initialMethod);
    else if (draft.method === 'text' && draft.written && participant()) choose('text');
  });

  return {
    relabel,
    /** Leaving the view: let go of the microphone. */
    destroy() {
      alive = false;
      recorder?.release();
      if (st.blobUrl) URL.revokeObjectURL(st.blobUrl);
    },
  };
}
