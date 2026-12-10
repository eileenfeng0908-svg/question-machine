/**
 * Homepage bootstrap: draw the typewriter, wire up its keys and the
 * language switch.
 */
import { QUESTIONS } from '../../data/questions.js';
import { ACTIVE_KEYS } from '../../data/keymap.js';
import { STRINGS, getLang, setupLangSwitch } from './i18n.js';
import { VIEWBOX } from './typewriter/layout.js';
import { typewriterMarkup, renderPaper } from './typewriter/illustration.js';
import { renderKeyboard, relabelKeys } from './typewriter/keyboard.js';
import { setupInteraction } from './typewriter/interaction.js';

const svg = document.getElementById('typewriter');
const questionOrder = Object.keys(QUESTIONS);
let lang = getLang();

/** Language of the text typed on the sheet, whatever the interface language. */
const PAPER_LANG = 'en';

svg.setAttribute('viewBox', `${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`);
svg.innerHTML = typewriterMarkup({ plateText: STRINGS[lang].plate });

const keyOptions = () => ({
  activeKeys: ACTIVE_KEYS,
  questionOrder,
  labelFor: (key, n) => STRINGS[lang].keyLabel(key, n),
});
const keyEls = renderKeyboard(svg, keyOptions());

if (new URLSearchParams(location.search).has('debug')) svg.classList.add('debug-hits');

setupInteraction(svg, keyEls, {
  onOpen(questionId) {
    const url = `question.html?q=${encodeURIComponent(questionId)}&lang=${lang}`;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = url; }, reduce ? 0 : 520);
  },
});

setupLangSwitch(document.querySelector('.lang-switch'), lang, (next) => {
  lang = next;
  const s = STRINGS[lang];
  document.title = s.docTitle;
  svg.setAttribute('aria-label', s.typewriterLabel);
  renderPaper(svg, STRINGS[PAPER_LANG].paper);
  relabelKeys(keyEls, keyOptions());
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = s[el.dataset.i18n]; });
});
