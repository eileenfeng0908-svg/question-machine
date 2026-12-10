/**
 * Homepage bootstrap: draw the typewriter, ask the visitor's age, then
 * unlock the marked keys — each press deals a random question for that age.
 */
import { MARKED_KEYS } from '../../data/keymap.js';
import { ageGroup } from '../../data/ages.js';
import { STRINGS, getLang, setupLangSwitch } from './i18n.js';
import { getAge, setAge, draw } from './deck.js';
import { VIEWBOX } from './typewriter/layout.js';
import { typewriterMarkup, renderPaper } from './typewriter/illustration.js';
import { renderKeyboard, relabelKeys, setKeysReady } from './typewriter/keyboard.js';
import { setupInteraction } from './typewriter/interaction.js';

const svg = document.getElementById('typewriter');
const ageStep = document.getElementById('age-step');
const keyStep = document.getElementById('key-step');
let lang = getLang();
let age = getAge();

svg.setAttribute('viewBox', `${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`);
svg.innerHTML = typewriterMarkup({ plateText: STRINGS[lang].plate });

const keyOptions = () => ({
  activeKeys: MARKED_KEYS,
  labelFor: (key) => STRINGS[lang].keyLabel(key),
});
const keyEls = renderKeyboard(svg, keyOptions());

if (new URLSearchParams(location.search).has('debug')) svg.classList.add('debug-hits');

/* ----- age step ----- */
function showStep() {
  const ready = Boolean(age);
  setKeysReady(svg, keyEls, ready);
  ageStep.hidden = ready;
  keyStep.hidden = !ready;
  ageStep.querySelectorAll('[data-age]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.age === age)));
  if (ready) document.getElementById('age-current').textContent = STRINGS[lang].ageCurrent(ageGroup(age).label);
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

document.getElementById('age-change').addEventListener('click', () => {
  age = null;
  setAge(null);
  showStep();
  ageStep.querySelector('[data-age]')?.focus();
});

/* ----- keys ----- */
setupInteraction(svg, keyEls, {
  onOpen(key) {
    const q = draw(age);
    if (!q) return;
    const params = new URLSearchParams({ q, key, age, lang });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = `question.html?${params}`; }, reduce ? 0 : 520);
  },
  onLocked() {
    // A marked key was pressed before choosing an age: draw the eye to the prompt.
    ageStep.classList.remove('is-nudged');
    void ageStep.offsetWidth;
    ageStep.classList.add('is-nudged');
  },
});

/* ----- language ----- */
setupLangSwitch(document.querySelector('.lang-switch'), lang, (next) => {
  lang = next;
  const s = STRINGS[lang];
  document.title = s.docTitle;
  svg.setAttribute('aria-label', s.typewriterLabel);
  renderPaper(svg, s.paper);
  relabelKeys(keyEls, keyOptions());
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = s[el.dataset.i18n]; });
  showStep();
});

// Back from a question page via the browser: keep the step in sync.
window.addEventListener('pageshow', (e) => { if (e.persisted) { age = getAge(); showStep(); } });
