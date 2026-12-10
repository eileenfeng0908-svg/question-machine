/**
 * Question page (placeholder for this stage): types the question out on a
 * sheet of paper. Recording, transcription and storage come later.
 */
import { QUESTIONS } from '../../data/questions.js';
import { keyForQuestion } from '../../data/keymap.js';
import { STRINGS, getLang, setupLangSwitch } from './i18n.js';

const id = new URLSearchParams(location.search).get('q');
const question = QUESTIONS[id];
const key = keyForQuestion(id);
const number = String(Object.keys(QUESTIONS).indexOf(id) + 1).padStart(2, '0');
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
    el.textContent = chars.slice(0, ++i).join('');
    if (i < chars.length) typingTimer = setTimeout(step, 28 + Math.random() * 46);
  };
  typingTimer = setTimeout(step, 350);
}

setupLangSwitch(document.querySelector('.lang-switch'), getLang(), (lang) => {
  const s = STRINGS[lang];
  document.title = s.docTitleQuestion;
  document.querySelectorAll('[data-home]').forEach((a) => { a.href = `./?lang=${lang}`; });
  $('q-back').textContent = s.question.back;
  if (!question) {
    $('q-meta').textContent = '';
    $('q-text').textContent = s.question.missing;
    $('q-note').textContent = '';
    return;
  }
  $('q-meta').textContent = s.question.heading(number, key ?? '—');
  $('q-note').textContent = s.question.pending;
  typeOut($('q-text'), question[lang]);
});

requestAnimationFrame(() => document.body.classList.remove('is-arriving'));
