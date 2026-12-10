/**
 * The pseudonymous participant and their consent.
 *
 * A random participant ID is made when consent is given and kept in
 * sessionStorage: it lasts for this visit (this browser tab) and is gone
 * when the tab closes, so the next visitor at an installation kiosk starts
 * fresh. No name, email or other identifying detail is ever asked for.
 */
import { CONSENT, CONSENT_VERSION } from '../../data/consent.js';
import { post } from './api.js';

const KEY = 'human-perhaps:participant';
const DECLINED = 'human-perhaps:declined';

const read = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/** The consented participant for this visit, or null. */
export function participant() {
  const p = read(KEY);
  return p && p.consent_version === CONSENT_VERSION ? p : null;
}
export const declined = () => Boolean(read(DECLINED));

/** The server no longer knows this participant (e.g. their data was deleted): ask again. */
export function forgetParticipant() { write(KEY, null); }
export const shortCode = (id) => id.slice(0, 8).toUpperCase();

let dialog = null;

function renderDialog(lang, state = {}) {
  const c = CONSENT[lang];
  dialog.lang = lang === 'zh' ? 'zh-Hans' : 'en';
  dialog.innerHTML = `
    <form method="dialog" class="consent-sheet">
      <h2 class="consent-title">${c.title}</h2>
      <p class="consent-lead">${c.lead}</p>
      <dl class="consent-list">
        ${c.sections.map(([h, t]) => `<dt>${h}</dt><dd>${t}</dd>`).join('')}
      </dl>
      ${c.contact ? `<p class="consent-contact">${c.contact}</p>` : ''}
      <p class="consent-status" role="status">${state.message ?? ''}</p>
      <div class="consent-actions">
        <button type="button" class="ink-button" data-consent="agree" ${state.busy ? 'disabled' : ''}>${c.agree}</button>
        <button type="button" class="quiet-button" data-consent="decline" ${state.busy ? 'disabled' : ''}>${c.decline}</button>
      </div>
      <p class="consent-version">${CONSENT_VERSION}</p>
    </form>`;
}

/**
 * Ask for consent if this visit has not given it yet.
 * Resolves to the participant, or null if they decline.
 */
export function requireConsent({ lang, group }) {
  const existing = participant();
  if (existing) return Promise.resolve(existing);

  dialog ??= Object.assign(document.createElement('dialog'), { className: 'consent', id: 'consent' });
  if (!dialog.isConnected) document.body.append(dialog);
  renderDialog(lang);

  return new Promise((resolve) => {
    const onClick = async (e) => {
      const which = e.target.closest('[data-consent]')?.dataset.consent;
      if (!which) return;
      if (which === 'decline') {
        write(DECLINED, true);
        finish(null);
        return;
      }
      const id = crypto.randomUUID();
      renderDialog(lang, { busy: true, message: CONSENT[lang].saving });
      try {
        await post('/api/participant', {
          participant_id: id,
          participant_group: group ?? null,
          interface_lang: lang,
          consent_version: CONSENT_VERSION,
        });
        const p = { id, consent_version: CONSENT_VERSION, consented_at: new Date().toISOString() };
        write(KEY, p);
        write(DECLINED, null);
        finish(p);
      } catch {
        renderDialog(lang, { message: CONSENT[lang].failed });
      }
    };
    const onCancel = (e) => { e.preventDefault(); write(DECLINED, true); finish(null); };
    function finish(result) {
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('cancel', onCancel);
      dialog.close();
      resolve(result);
    }
    dialog.addEventListener('click', onClick);
    dialog.addEventListener('cancel', onCancel);
    dialog.showModal();
    dialog.querySelector('.consent-sheet').scrollTop = 0;
  });
}

/** Keep an open consent dialog in step with the language switch. */
export function relabelConsent(lang) {
  if (dialog?.open) renderDialog(lang);
}
