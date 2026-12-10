/**
 * Page controller. One page, two views:
 *
 *  home      The typewriter. Choose an age, then press a marked key to be
 *            dealt a random question for that age; or switch to "type your
 *            own question".
 *  question  The dealt question typed out on a sheet. Its URL
 *            (?q=q04&key=H&age=14%2B) can be shared or reloaded, and the
 *            browser's back button returns to the typewriter.
 *
 * The question opens on the same page (no navigation) so the sound the key
 * press unlocked keeps playing while the question types out.
 */
import { MARKED_KEYS } from '../../data/keymap.js';
import { ageGroup } from '../../data/ages.js';
import { QUESTIONS } from '../../data/questions.js';
import { STRINGS, getLang, setupLangSwitch } from './i18n.js';
import { getAge, setAge, draw } from './deck.js';
import { VIEWBOX } from './typewriter/layout.js';
import { typewriterMarkup, renderPaper, renderPlate } from './typewriter/illustration.js';
import { renderKeyboard, relabelKeys, setKeysReady } from './typewriter/keyboard.js';
import { setupInteraction } from './typewriter/interaction.js';
import { showQuestion, render as renderQuestion, hideQuestion } from './question-view.js';
import { logDealt, saveTyped } from './store.js';
import { ding } from './sound.js';

const $ = (id) => document.getElementById(id);
const svg = $('typewriter');
const homeView = $('home-view');
const questionView = $('question-view');
const ageStep = $('age-step');
const keyStep = $('key-step');
const typeStep = $('type-step');
const typeEnterRow = $('type-enter-row');
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let lang = getLang();
let age = getAge();
let typing = false;

svg.setAttribute('viewBox', `${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`);
svg.innerHTML = typewriterMarkup({ plateText: STRINGS[lang].plate });

const keyOptions = () => ({
  activeKeys: MARKED_KEYS,
  labelFor: (key) => STRINGS[lang].keyLabel(key),
});
const keyEls = renderKeyboard(svg, keyOptions());

if (new URLSearchParams(location.search).has('debug')) svg.classList.add('debug-hits');

/* ----- home steps: age → marked keys, or typing ----- */
function showStep() {
  const ready = Boolean(age);
  setKeysReady(svg, keyEls, ready && !typing);
  ageStep.hidden = typing || ready;
  keyStep.hidden = typing || !ready;
  typeStep.hidden = !typing;
  typeEnterRow.hidden = typing;
  ageStep.querySelectorAll('[data-age]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.age === age)));
  if (ready) $('age-current').textContent = STRINGS[lang].ageCurrent(ageGroup(age).label);
}

ageStep.querySelectorAll('[data-age]').forEach((button) => {
  button.addEventListener('click', () => {
    age = button.dataset.age;
    setAge(age);
    showStep();
    // Hand focus to the first marked key so keyboard users can carry on.
    keyEls.get(Object.keys(MARKED_KEYS)[0])?.focus({ preventScroll: true });
  });
});

$('age-change').addEventListener('click', () => {
  age = null;
  setAge(null);
  showStep();
  ageStep.querySelector('[data-age]')?.focus();
});

/* ----- the machine ----- */
const machine = setupInteraction(svg, keyEls, {
  input: $('type-input'),
  onOpen(key) {
    const q = draw(age);
    if (!q) return;
    logDealt({ questionId: q, age, key, lang });
    history.pushState({ fromHome: true }, '', `?${new URLSearchParams({ q, key, age })}`);
    swapTo(route);
  },
  onLocked() {
    // A marked key was pressed before choosing an age: draw the eye to the prompt.
    ageStep.classList.remove('is-nudged');
    void ageStep.offsetWidth;
    ageStep.classList.add('is-nudged');
  },
});

function setTyping(on) {
  typing = on;
  machine.setMode(on ? 'typing' : 'questions');
  showStep();
}
$('type-enter').addEventListener('click', () => setTyping(true));
$('type-exit').addEventListener('click', () => { setTyping(false); $('type-enter').focus(); });
$('type-clear').addEventListener('click', () => machine.clearSheet());

/* "done": keep the visitor's question in Supabase */
const typeMessage = $('type-message');
let messageTimer = null;
function say(key, { hold = false } = {}) {
  clearTimeout(messageTimer);
  typeMessage.textContent = STRINGS[lang][key];
  typeMessage.classList.toggle('is-note', key !== 'typeInstruction');
  if (!hold && key !== 'typeInstruction') messageTimer = setTimeout(() => say('typeInstruction'), 4200);
}
let saving = false;
$('type-done').addEventListener('click', async () => {
  const body = $('type-input').value.trim();
  if (!body) { say('typeEmpty'); return; }
  if (saving) return;
  saving = true;
  say('typeSaving', { hold: true });
  try {
    await saveTyped({ body, age, lang });
    ding();
    machine.clearSheet({ quiet: true });
    say('typeSaved');
  } catch (err) {
    console.warn('[save] could not keep the typed question', err);
    say('typeFailed');
  } finally {
    saving = false;
  }
});
window.addEventListener('keydown', (e) => { if (typing && e.key === 'Escape') setTyping(false); });

/* ----- views ----- */
function route() {
  const p = new URLSearchParams(location.search);
  const id = p.get('q');
  if (id && QUESTIONS[id]) {
    homeView.hidden = true;
    questionView.hidden = false;
    document.body.classList.replace('home', 'question-page');
    machine.setMode('off');
    showQuestion({ id, key: p.get('key') ?? '—', age: p.get('age') }, lang);
    document.title = STRINGS[lang].docTitleQuestion;
    window.scrollTo(0, 0);
  } else {
    hideQuestion();
    questionView.hidden = true;
    homeView.hidden = false;
    document.body.classList.replace('question-page', 'home');
    machine.reset();
    machine.setMode(typing ? 'typing' : 'questions');
    age = getAge();
    showStep();
    document.title = STRINGS[lang].docTitle;
  }
}

/** Fade the page out, change it, fade back in. */
function swapTo(change) {
  if (reduce()) { change(); return; }
  document.body.classList.add('is-leaving');
  setTimeout(() => {
    change();
    requestAnimationFrame(() => document.body.classList.remove('is-leaving'));
  }, 500);
}

$('q-back-link').addEventListener('click', (e) => {
  e.preventDefault();
  if (history.state?.fromHome) history.back();
  else { history.pushState(null, '', location.pathname); swapTo(route); }
});
window.addEventListener('popstate', () => swapTo(route));

/* ----- language: everything on the page follows the switch ----- */
setupLangSwitch(document.querySelector('.lang-switch'), lang, (next) => {
  lang = next;
  const s = STRINGS[lang];
  document.title = questionView.hidden ? s.docTitle : s.docTitleQuestion;
  svg.setAttribute('aria-label', s.typewriterLabel);
  renderPaper(svg, s.paper);
  renderPlate(svg, s.plate);
  relabelKeys(keyEls, keyOptions());
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = s[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', s[el.dataset.i18nAria]));
  showStep();
  if (!questionView.hidden) renderQuestion(lang);
});

route();
