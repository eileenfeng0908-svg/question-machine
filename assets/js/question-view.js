/**
 * The question view: the dealt question typed out on a sheet (one clack
 * per letter, a bell at the end), a speaker for the pre-recorded question,
 * and the answering desk beneath it.
 *
 * It lives on the same page as the typewriter, so the sound the visitor
 * unlocked by pressing a key carries straight on into the typing.
 *
 * Pre-recorded question audio: put files at
 *   audio/questions/en/q04.mp3   and   audio/questions/zh/q04.mp3
 * The speaker appears only for questions that have a file.
 */
import { questionText } from '../../data/questions.js';
import { ageGroup } from '../../data/ages.js';
import { STRINGS } from './i18n.js';
import { clack, ding, primeAudio, audible } from './sound.js';
import { mountAnswer } from './answer.js';

const $ = (id) => document.getElementById(id);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let timer = null;
let current = null;
let panel = null;
let voice = null; // the question's own recording
let fullText = '';

function typeOut(el, text) {
  clearTimeout(timer);
  fullText = text;
  if (reduce()) { el.textContent = text; return; }
  el.textContent = '';
  const chars = [...text];
  let i = 0;
  const step = () => {
    const ch = chars[i++];
    el.textContent = chars.slice(0, i).join('');
    if (audible()) clack({ heavy: ch === ' ' });
    if (i < chars.length) {
      const pause = ch === ' ' ? 60 : /[,.;:?!，。？！、；：]/.test(ch) ? 170 : 0;
      timer = setTimeout(step, 46 + Math.random() * 50 + pause);
    } else if (audible()) {
      timer = setTimeout(ding, 240);
    }
  };
  timer = setTimeout(step, 420);
}

/* ----- the speaker ----- */
function stopVoice() {
  if (!voice) return;
  voice.pause();
  $('q-listen').classList.remove('is-playing');
}

async function setupVoice(lang) {
  stopVoice();
  voice = null;
  const btn = $('q-listen');
  btn.hidden = true;
  const id = current?.id;
  const src = `audio/questions/${lang}/${id}.mp3`;
  try {
    const res = await fetch(src, { method: 'HEAD' });
    if (!res.ok || current?.id !== id) return;
  } catch { return; }
  voice = new Audio(src);
  voice.preload = 'none';
  voice.addEventListener('ended', () => btn.classList.remove('is-playing'));
  btn.hidden = false;
}

$('q-listen').addEventListener('click', () => {
  if (!voice) return;
  if (voice.paused) {
    clearTimeout(timer); // finish the sheet at once and let the voice speak
    $('q-text').textContent = fullText;
    voice.currentTime = 0;
    voice.play().then(() => $('q-listen').classList.add('is-playing')).catch(() => {});
  } else stopVoice();
});

/** Show question `id` (dealt by pressing `key`, for age group `age`). */
export function showQuestion({ id, key, age }, lang, { onSubmitted }) {
  current = { id, key, age };
  primeAudio(); // if the browser held sound back (e.g. a shared link), the first tap starts it
  panel?.destroy();
  panel = mountAnswer($('q-answer'), {
    kind: 'response',
    draftKey: `response:${id}`,
    questionId: id,
    lang: () => document.documentElement.dataset.lang || lang,
    group: () => current?.age ?? null,
    beforeRecord: stopVoice,
    onSubmitted,
  });
  render(lang);
}

/** Re-render in another language (types the question out again). */
export function render(lang) {
  if (!current) return;
  const s = STRINGS[lang];
  const group = ageGroup(current.age);
  $('q-back').textContent = s.question.back;
  $('q-listen').setAttribute('aria-label', s.answer.listen);
  $('q-listen').title = s.answer.listen;
  const text = questionText(current.id, lang);
  if (!text) {
    $('q-meta').textContent = '';
    $('q-text').textContent = s.question.missing;
    return;
  }
  $('q-meta').textContent = group ? s.question.heading(group.label, current.key) : '';
  typeOut($('q-text'), text);
  setupVoice(lang);
  panel?.relabel();
}

export function hideQuestion() {
  clearTimeout(timer);
  stopVoice();
  panel?.destroy();
  panel = null;
  current = null;
}
