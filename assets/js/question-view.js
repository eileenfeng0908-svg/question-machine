/**
 * The question view (placeholder for this stage): types the dealt question
 * out on a sheet of paper, one clacking letter at a time, and rings the
 * bell at the end. Recording, transcription and storage come later.
 *
 * It lives on the same page as the typewriter, so the sound the visitor
 * unlocked by pressing a key carries straight on into the typing.
 */
import { questionText } from '../../data/questions.js';
import { ageGroup } from '../../data/ages.js';
import { STRINGS } from './i18n.js';
import { clack, ding, primeAudio, audible } from './sound.js';

const $ = (id) => document.getElementById(id);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let timer = null;
let current = null;

function typeOut(el, text) {
  clearTimeout(timer);
  if (reduce()) { el.textContent = text; return; }
  el.textContent = '';
  const chars = [...text];
  let i = 0;
  const step = () => {
    const ch = chars[i++];
    el.textContent = chars.slice(0, i).join('');
    if (audible() && ch !== ' ') clack();
    else if (audible()) clack({ heavy: true });
    if (i < chars.length) {
      const pause = ch === ' ' ? 60 : /[,.;:?!，。？！、；：]/.test(ch) ? 170 : 0;
      timer = setTimeout(step, 46 + Math.random() * 50 + pause);
    } else if (audible()) {
      timer = setTimeout(ding, 240);
    }
  };
  timer = setTimeout(step, 420);
}

/** Show question `id` (dealt by pressing `key`, for age group `age`). */
export function showQuestion({ id, key, age }, lang) {
  current = { id, key, age };
  primeAudio(); // if the browser held sound back (e.g. a shared link), the first tap starts it
  render(lang);
}

/** Re-render in another language (types the question out again). */
export function render(lang) {
  if (!current) return;
  const s = STRINGS[lang];
  const group = ageGroup(current.age);
  $('q-back').textContent = s.question.back;
  const text = questionText(current.id, lang);
  if (!text) {
    $('q-meta').textContent = '';
    $('q-text').textContent = s.question.missing;
    $('q-note').textContent = '';
    return;
  }
  $('q-meta').textContent = group ? s.question.heading(group.label, current.key) : '';
  $('q-note').textContent = s.question.pending;
  typeOut($('q-text'), text);
}

export function hideQuestion() {
  clearTimeout(timer);
  current = null;
}
