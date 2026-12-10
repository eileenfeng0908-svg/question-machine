/**
 * Researcher archive. Every request goes to /api/admin, which checks the
 * signed session cookie; this page itself contains no participant data.
 */
const api = async (action, { params = {}, body } = {}) => {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/admin?${qs}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || data.error || res.status), { status: res.status, code: data.error });
  return data;
};

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const FILTERS = {
  responses: [
    ['question_id', 'Question', 'text', 'q04'],
    ['participant_group', 'Group', ['', '3-7', '8-13', '14+']],
    ['question_lang', 'Question language', ['', 'en', 'zh']],
    ['response_lang', 'Answer language', ['', 'en', 'zh', 'mixed', 'unknown']],
    ['response_method', 'Method', ['', 'voice', 'text']],
    ['transcription_status', 'Transcription', ['', 'completed', 'failed', 'not_configured', 'pending', 'processing', 'not_applicable']],
    ['incomplete', 'Only incomplete transcriptions', 'checkbox'],
    ['participant_id', 'Participant ID', 'text', 'full ID'],
  ],
  participant_questions: [
    ['participant_group', 'Group', ['', '3-7', '8-13', '14+']],
    ['interface_lang', 'Interface language', ['', 'en', 'zh']],
    ['question_lang', 'Question language', ['', 'en', 'zh', 'mixed', 'unknown']],
    ['submission_method', 'Method', ['', 'voice', 'text']],
    ['transcription_status', 'Transcription', ['', 'completed', 'failed', 'not_configured', 'pending', 'processing', 'not_applicable']],
    ['incomplete', 'Only incomplete transcriptions', 'checkbox'],
    ['participant_id', 'Participant ID', 'text', 'full ID'],
  ],
  participants: [
    ['participant_group', 'Group', ['', '3-7', '8-13', '14+']],
    ['code', 'Visit code (first 8)', 'text', 'e.g. 3F9A21C0'],
  ],
  dealt_questions: [
    ['question_id', 'Question', 'text', 'q04'],
    ['age_group', 'Group', ['', '3-7', '8-13', '14+']],
    ['lang', 'Language', ['', 'en', 'zh']],
  ],
};

let table = 'responses';

function drawFilters() {
  $('#filters').innerHTML = FILTERS[table].map(([name, label, kind, ph]) => {
    if (kind === 'checkbox') return `<label><span>${label}</span><input type="checkbox" name="${name}" value="1"></label>`;
    if (Array.isArray(kind)) return `<label>${label}<select name="${name}">${kind.map((v) => `<option value="${v}">${v || 'all'}</option>`).join('')}</select></label>`;
    return `<label>${label}<input name="${name}" placeholder="${ph ?? ''}"></label>`;
  }).join('') + '<button type="submit">Apply</button>';
}

function filterParams() {
  const out = {};
  new FormData($('#filters')).forEach((v, k) => { if (v && k !== 'code') out[k] = String(v).trim(); });
  return out;
}

const statusCls = (s) => `status-${s}`;
const incomplete = (r) => (r.response_method ?? r.submission_method) === 'voice' && r.transcription_status !== 'completed';

function block(title, value) {
  const empty = value == null || value === '';
  return `<div><h3>${title}</h3><div class="text ${empty ? 'empty' : ''}">${empty ? '—' : esc(value)}</div></div>`;
}

function audioControls(r) {
  if (!r.audio_path) return '';
  return `<button type="button" data-play="${esc(r.audio_path)}">Play recording</button>
          <button type="button" data-download="${esc(r.audio_path)}">Download</button>
          ${incomplete(r) ? `<button type="button" data-retranscribe="${esc(r.audio_path)}">Retry transcription</button>` : ''}
          ${r.transcription_detail?.transcription_error ? `<p class="why">Last attempt (${esc(r.transcription_detail.transcription_provider ?? '')} ${esc(r.transcription_detail.transcription_model ?? '')}, ${esc(r.transcription_detail.transcription_attempts)} tries): ${esc(r.transcription_detail.transcription_error)}</p>` : ''}`;
}

function card(r) {
  if (table === 'responses') {
    return `<article class="card ${incomplete(r) ? 'is-incomplete' : ''}">
      <div class="meta"><b>${esc(r.question_id)}</b><span>group ${esc(r.participant_group)}</span><span>${esc(r.response_method)}</span>
        <span>asked in ${esc(r.question_lang)} · answered in ${esc(r.response_lang)}</span>
        <span class="${statusCls(r.transcription_status)}">transcription: ${esc(r.transcription_status)}</span>
        ${r.duration_seconds != null ? `<span>${esc(r.duration_seconds)} s</span>` : ''}
        <span>${esc(new Date(r.submitted_at).toLocaleString())}</span><span>participant ${esc(r.participant_id)}</span>
        <span>response ${esc(r.id)}</span><span>consent ${esc(r.consent_version)}</span></div>
      <p class="q">${esc(r.question_text)}</p>
      <div class="cols">${r.response_method === 'text'
        ? block('Written answer', r.written_response)
        : block('Machine transcription (original)', r.transcript_original) + block('Participant’s corrected version', r.transcript_corrected)}</div>
      <div class="row-actions">${audioControls(r)}</div>
    </article>`;
  }
  if (table === 'participant_questions') {
    return `<article class="card ${incomplete(r) ? 'is-incomplete' : ''}">
      <div class="meta"><span>group ${esc(r.participant_group ?? '—')}</span><span>${esc(r.submission_method)}</span>
        <span>interface ${esc(r.interface_lang)} · question in ${esc(r.question_lang)}</span>
        <span class="${statusCls(r.transcription_status)}">transcription: ${esc(r.transcription_status)}</span>
        <span>${esc(new Date(r.submitted_at).toLocaleString())}</span><span>participant ${esc(r.participant_id)}</span><span>id ${esc(r.id)}</span></div>
      <div class="cols">${r.submission_method === 'text'
        ? block('Written question', r.written_question)
        : block('Machine transcription (original)', r.transcript_original) + block('Participant’s corrected version', r.transcript_corrected)}</div>
      <div class="row-actions">${audioControls(r)}</div>
    </article>`;
  }
  if (table === 'participants') {
    return `<article class="card"><div class="meta"><b>${esc(r.id.slice(0, 8).toUpperCase())}</b><span>${esc(r.id)}</span>
      <span>group ${esc(r.participant_group ?? '—')}</span><span>${esc(r.interface_lang)}</span>
      <span>consent ${esc(r.consent_version)} at ${esc(new Date(r.consented_at).toLocaleString())}</span></div>
      <div class="row-actions">
        <button type="button" data-show="${esc(r.id)}">Show their answers</button>
        <button type="button" class="danger" data-delete="${esc(r.id)}">Delete all their data</button>
      </div></article>`;
  }
  return `<article class="card"><div class="meta"><b>${esc(r.question_id)}</b><span>group ${esc(r.age_group)}</span>
    <span>key ${esc(r.key ?? '—')}</span><span>${esc(r.lang)}</span><span>${esc(new Date(r.created_at).toLocaleString())}</span>
    <span>participant ${esc(r.participant_id ?? '— (before consent logging)')}</span></div></article>`;
}

async function load() {
  $('#rows').innerHTML = '<p>Loading…</p>';
  try {
    const { rows, total } = await api('data', { params: { table, ...filterParams() } });
    const code = new FormData($('#filters')).get('code')?.toString().trim().toLowerCase();
    const shown = code ? rows.filter((r) => r.id.startsWith(code)) : rows;
    $('#count').textContent = `${shown.length} shown${total > rows.length ? ` (of ${total}; narrow the filters to see more)` : ''}`;
    $('#rows').innerHTML = shown.map(card).join('') || '<p>Nothing here yet.</p>';
  } catch (err) {
    if (err.status === 401) return signedOut();
    $('#rows').innerHTML = `<p>Could not load: ${esc(err.message)}</p>`;
  }
}

function signedOut() {
  $('#archive').hidden = true;
  $('#logout').hidden = true;
  $('#login').hidden = false;
  $('#password').focus();
}
function signedIn() {
  $('#login').hidden = true;
  $('#archive').hidden = false;
  $('#logout').hidden = false;
  drawFilters();
  load();
}

$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-msg').textContent = '';
  try {
    await api('login', { body: { password: $('#password').value } });
    $('#password').value = '';
    signedIn();
  } catch (err) {
    $('#login-msg').textContent = { wrong_password: 'That password is not right.', rate_limited: 'Too many tries. Wait fifteen minutes.',
      admin_not_configured: 'The archive is not set up yet (ADMIN_PASSWORD / ADMIN_SESSION_SECRET).' }[err.code] ?? err.message;
  }
});
$('#logout').addEventListener('click', async () => { await api('logout', { body: {} }).catch(() => {}); signedOut(); });

document.querySelector('.tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-table]');
  if (!b) return;
  table = b.dataset.table;
  document.querySelectorAll('.tabs [data-table]').forEach((t) => t.setAttribute('aria-selected', String(t === b)));
  drawFilters();
  load();
});
$('#filters').addEventListener('submit', (e) => { e.preventDefault(); load(); });

document.querySelector('.actions').addEventListener('click', (e) => {
  const format = e.target.closest('[data-export]')?.dataset.export;
  if (!format) return;
  const qs = new URLSearchParams({ action: 'export', table, format, ...filterParams() });
  location.href = `/api/admin?${qs}`; // the cookie goes along; the server sends a file
});

$('#rows').addEventListener('click', async (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  try {
    if (t.dataset.play) {
      const { url } = await api('audio', { params: { path: t.dataset.play } });
      const a = Object.assign(document.createElement('audio'), { controls: true, src: url, autoplay: true });
      t.replaceWith(a);
    } else if (t.dataset.download) {
      const { url } = await api('audio', { params: { path: t.dataset.download, download: '1' } });
      location.href = url;
    } else if (t.dataset.retranscribe) {
      t.disabled = true;
      t.textContent = 'Transcribing…';
      const r = await api('retranscribe', { body: { path: t.dataset.retranscribe } });
      t.textContent = r.status === 'completed' ? 'Transcribed' : `Still ${r.status}${r.error ? `: ${r.error}` : ''}`;
      if (r.status === 'completed') load();
    } else if (t.dataset.show) {
      table = 'responses';
      document.querySelectorAll('.tabs [data-table]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.table === 'responses')));
      drawFilters();
      $('#filters [name="participant_id"]').value = t.dataset.show;
      load();
    } else if (t.dataset.delete) {
      const id = t.dataset.delete;
      const typed = prompt(`This permanently deletes every answer, question, recording and log entry of participant ${id.slice(0, 8).toUpperCase()}. It cannot be undone.\n\nType the full participant ID to confirm:\n${id}`);
      if (typed !== id) return;
      const r = await api('delete-participant', { body: { participant_id: id, confirm: typed } });
      alert(`Deleted: ${r.participants} participant, ${r.files} recording(s).`);
      load();
    }
  } catch (err) {
    if (err.status === 401) return signedOut();
    alert(`That did not work: ${err.message}`);
  }
});

api('me').then(signedIn).catch(signedOut);
