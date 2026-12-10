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
import { typewriterMarkup, renderPaper, renderPlate, deskMarkup, DESK_VIEWBOX } from './typewriter/illustration.js';
import { renderKeyboard, relabelKeys, setKeysReady } from './typewriter/keyboard.js';
import { setupInteraction } from './typewriter/interaction.js';
import { showQuestion, render as renderQuestion, hideQuestion } from './question-view.js';
import { logDealt } from './store.js';
import { mountAnswer } from './answer.js';
import { relabelConsent } from './participant.js';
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

// envelopes, slips and a pencil on the desk (CSS shows them only where there is room)
const desk = $('desk-props');
desk.setAttribute('viewBox', `${DESK_VIEWBOX.x} ${DESK_VIEWBOX.y} ${DESK_VIEWBOX.w} ${DESK_VIEWBOX.h}`);
desk.innerHTML = deskMarkup();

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

/* "done": carry the typed question to its own sheet, to review and submit */
const typeMessage = $('type-message');
let messageTimer = null;
function say(key) {
  clearTimeout(messageTimer);
  typeMessage.textContent = STRINGS[lang][key];
  typeMessage.classList.toggle('is-note', key !== 'typeInstruction');
  if (key !== 'typeInstruction') messageTimer = setTimeout(() => say('typeInstruction'), 4200);
}
$('type-done').addEventListener('click', () => {
  const body = $('type-input').value;
  if (!body.trim()) { say('typeEmpty'); return; }
  pendingTyped = body;
  go({ ask: '1' });
});
window.addEventListener('keydown', (e) => { if (typing && e.key === 'Escape') setTyping(false); });

/* ----- views: home · question · own question · kept ----- */
const ownView = $('own-view');
const thanksView = $('thanks-view');
let pendingTyped = null;
let ownPanel = null;

function showOnly(view) {
  for (const v of [homeView, questionView, ownView, thanksView]) v.hidden = v !== view;
  document.body.classList.toggle('home', view === homeView);
  document.body.classList.toggle('question-page', view !== homeView);
  if (view !== homeView) { machine.setMode('off'); window.scrollTo(0, 0); }
  if (view !== questionView) hideQuestion();
  if (view !== ownView) { ownPanel?.destroy(); ownPanel = null; }
}

function onSubmitted(kind) {
  if (kind === 'participant_question') machine.clearSheet({ quiet: true });
  ding();
  history.replaceState({ fromHome: history.state?.fromHome }, '', `?kept=${kind === 'response' ? 'answer' : 'question'}`);
  swapTo(route);
}

function route() {
  const p = new URLSearchParams(location.search);
  const id = p.get('q');
  const s = STRINGS[lang];
  if (id && QUESTIONS[id]) {
    showOnly(questionView);
    showQuestion({ id, key: p.get('key') || null, age: p.get('age') || getAge() }, lang, { onSubmitted });
    document.title = s.docTitleQuestion;
  } else if (p.has('ask')) {
    showOnly(ownView);
    ownPanel?.destroy();
    ownPanel = mountAnswer($('own-answer'), {
      kind: 'participant_question',
      draftKey: 'own',
      lang: () => lang,
      group: () => getAge(),
      initialText: pendingTyped ?? undefined,
      initialMethod: pendingTyped ? 'text' : undefined,
      onSubmitted,
    });
    pendingTyped = null;
    document.title = s.own.docTitle;
  } else if (p.has('kept')) {
    showOnly(thanksView);
    const kind = p.get('kept') === 'question' ? 'question' : 'response';
    $('thanks-text').textContent = s.thanks[kind];
    thanksView.querySelector('[data-go="another"]').hidden = !getAge();
    document.title = s.thanks.docTitle;
  } else {
    showOnly(homeView);
    machine.reset();
    machine.setMode(typing ? 'typing' : 'questions');
    age = getAge();
    showStep();
    document.title = s.docTitle;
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

/** Go to a view, adding it to the browser's history. */
function go(params) {
  const qs = params ? `?${new URLSearchParams(params)}` : location.pathname;
  history.pushState({ fromHome: true }, '', qs);
  swapTo(route);
}

function goHome() {
  if (typing) setTyping(false);
  history.pushState(null, '', location.pathname);
  swapTo(route);
}

document.querySelectorAll('[data-back]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (history.state?.fromHome && !new URLSearchParams(location.search).has('kept')) history.back();
  else goHome();
}));

thanksView.addEventListener('click', (e) => {
  const where = e.target.closest('[data-go]')?.dataset.go;
  if (where === 'home') goHome();
  if (where === 'ask') go({ ask: '1' });
  if (where === 'another') {
    const a = getAge();
    const q = a && draw(a);
    if (!q) { goHome(); return; }
    logDealt({ questionId: q, age: a, key: null, lang });
    go({ q, age: a });
  }
});
window.addEventListener('popstate', () => swapTo(route));

/* ----- language: everything on the page follows the switch ----- */
setupLangSwitch(document.querySelector('.lang-switch'), lang, (next) => {
  lang = next;
  const s = STRINGS[lang];
  document.title = homeView.hidden ? s.docTitleQuestion : s.docTitle;
  svg.setAttribute('aria-label', s.typewriterLabel);
  renderPaper(svg, s.paper);
  renderPlate(svg, s.plate);
  relabelKeys(keyEls, keyOptions());
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = s[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', s[el.dataset.i18nAria]));
  document.querySelectorAll('[data-i18n-own]').forEach((el) => { el.textContent = s.own[el.dataset.i18nOwn]; });
  document.querySelectorAll('[data-i18n-thanks]').forEach((el) => { el.textContent = s.thanks[el.dataset.i18nThanks]; });
  document.querySelectorAll('[data-i18n-q]').forEach((el) => { el.textContent = s.question[el.dataset.i18nQ]; });
  showStep();
  relabelConsent(lang);
  if (!questionView.hidden) renderQuestion(lang);
  if (!ownView.hidden) { ownPanel?.relabel(); document.title = s.own.docTitle; }
  if (!thanksView.hidden) {
    $('thanks-text').textContent = s.thanks[new URLSearchParams(location.search).get('kept') === 'question' ? 'question' : 'response'];
    document.title = s.thanks.docTitle;
  }
});

route();
