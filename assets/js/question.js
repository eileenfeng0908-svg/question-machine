/**
 * Question page (placeholder for this stage): types the dealt question out
 * on a sheet of paper. Recording, transcription and storage come later.
 *
 * URL: question.html?q=q04&key=H&age=14%2B&lang=en
 */
import { questionText } from '../../data/questions.js';
import { ageGroup } from '../../data/ages.js';
import { STRINGS, getLang, setupLangSwitch } from './i18n.js';
import { clack, ding, primeAudio, audible } from './sound.js';

const params = new URLSearchParams(location.search);
const id = params.get('q');
const key = params.get('key') ?? '—';
const age = ageGroup(params.get('age'));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (sel) => document.getElementById(sel);
let typingTimer = null;

function typeOut(el, text) {
  clearTimeout(typingTimer);
  if (reduce) { el.textContent = text; return; }
  el.textContent = '';
  const chars = [...text];
  let i = 0;
  const step = () => {
    const ch = chars[i++];
    el.textContent = chars.slice(0, i).join('');
    // every letter strikes the platen; spaces are the heavier space bar
    if (audible()) ch === ' ' ? clack({ heavy: true }) : clack();
    if (i < chars.length) {
      const pause = ch === ' ' ? 70 : /[,.;:?!，。？！]/.test(ch) ? 160 : 0;
      typingTimer = setTimeout(step, 48 + Math.random() * 52 + pause);
    } else if (audible()) {
      typingTimer = setTimeout(ding, 220);
    }
  };
  typingTimer = setTimeout(step, 450);
}

primeAudio();

setupLangSwitch(document.querySelector('.lang-switch'), getLang(), (lang) => {
  const s = STRINGS[lang];
  document.title = s.docTitleQuestion;
  document.querySelectorAll('[data-home]').forEach((a) => { a.href = `./?lang=${lang}`; });
  $('q-back').textContent = s.question.back;

  const text = questionText(id, lang);
  if (!text) {
    $('q-meta').textContent = '';
    $('q-text').textContent = s.question.missing;
    $('q-note').textContent = '';
    return;
  }
  $('q-meta').textContent = age ? s.question.heading(age.label, key) : '';
  $('q-note').textContent = s.question.pending;
  typeOut($('q-text'), text);
});

requestAnimationFrame(() => document.body.classList.remove('is-arriving'));
