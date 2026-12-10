/**
 * Interface strings and language state (English / Simplified Chinese).
 */
export const STRINGS = {
  en: {
    htmlLang: 'en',
    docTitle: 'The Question Machine — an interactive typewriter',
    docTitleQuestion: 'A question — The Question Machine',
    // The sheet in the typewriter is always typed in English (see main.js, PAPER_LANG).
    paper: {
      number: 'No. 01',
      title: 'The Question Machine',
      subtitle: 'an interactive typewriter',
      after: ['after Roald Dahl’s Grammatizator', '& John Searle’s Chinese Room'],
    },
    plate: 'GRAMMATIZATOR',
    instruction: 'Press a marked key to uncover a question.',
    colophon: 'An installation & research project · after Roald Dahl, “The Great Automatic Grammatizator” (1953) & John Searle, the Chinese Room (1980)',
    keyLabel: (key, n) => `Key ${key} — question ${n}`,
    typewriterLabel: 'A vintage typewriter. Marked keys open questions.',
    question: {
      heading: (n, key) => `No. ${n} · key ${key}`,
      missing: 'This key has not been given a question yet.',
      pending: 'The recording desk is still being assembled. Soon you will be able to answer aloud.',
      back: 'Return to the typewriter',
    },
  },
  zh: {
    htmlLang: 'zh-Hans',
    docTitle: '提问机器 —— 一台互动打字机',
    docTitleQuestion: '一个问题 —— 提问机器',
    paper: {
      number: '第 01 号',
      title: '提 问 机 器',
      subtitle: '—— 一台互动打字机 ——',
      after: ['致 罗尔德·达尔《伟大的自动语法机》', '与 约翰·塞尔「中文屋」'],
    },
    plate: 'GRAMMATIZATOR',
    instruction: '轻触带有白色描边的按键，开启一个问题。',
    colophon: '一项装置与研究计划 · 致敬罗尔德·达尔《伟大的自动语法机》（1953）与约翰·塞尔的「中文屋」思想实验（1980）',
    keyLabel: (key, n) => `按键 ${key} —— 第 ${n} 个问题`,
    typewriterLabel: '一台老式打字机。带有标记的按键会开启问题。',
    question: {
      heading: (n, key) => `第 ${n} 号 · 按键 ${key}`,
      missing: '这个按键还没有被分配问题。',
      pending: '录音台仍在组装中。不久之后，你就可以开口作答。',
      back: '回到打字机',
    },
  },
};

const STORAGE_KEY = 'question-machine:lang';

export function getLang() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (fromUrl && STRINGS[fromUrl]) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch { /* storage unavailable */ }
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function saveLang(lang) {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
}

/**
 * Wire up a `.lang-switch` element containing buttons with data-lang.
 * Calls onChange(lang) whenever the language changes (and once on setup).
 */
export function setupLangSwitch(root, initial, onChange) {
  const buttons = [...root.querySelectorAll('[data-lang]')];
  const apply = (lang) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.documentElement.lang = STRINGS[lang].htmlLang;
    document.documentElement.dataset.lang = lang;
    saveLang(lang);
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', lang);
      history.replaceState(history.state, '', url);
    }
    onChange(lang);
  };
  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.lang)));
  apply(initial);
}
