/**
 * Interface strings and language state (English / Simplified Chinese).
 */
export const STRINGS = {
  en: {
    htmlLang: 'en',
    docTitle: 'Human, Perhaps — a digital Chinese Room',
    docTitleQuestion: 'A question — Human, Perhaps',
    paper: {
      number: 'No. 01',
      title: 'Human, Perhaps',
      subtitle: 'a digital Chinese Room',
      // A few lines of verse beneath the title (public domain).
      poem: {
        lines: ['I’m Nobody! Who are you?', 'Are you – Nobody – too?'],
        by: 'Emily Dickinson',
      },
    },
    plate: 'GRAMMATIZATOR',
    langLabel: 'Language',
    agePrompt: 'Before we begin, how old are you?',
    ageLabel: 'Age',
    instruction: 'Press a marked key to uncover a question.',
    typeEnter: 'Or type your own question',
    typeInstruction: 'Type your question on your keyboard, or tap the keys.',
    typeClear: 'fresh sheet',
    typeDone: 'done',
    typeSaving: 'Keeping your question…',
    typeSaved: 'Thank you. Your question has been kept.',
    typeFailed: 'It could not be kept just now. Please try again.',
    typeEmpty: 'Type a question first.',
    typeExit: 'back',
    typeInputLabel: 'Your question',
    colophon: 'An installation & research project · after Roald Dahl, “The Great Automatic Grammatizator” (1953) & John Searle, the Chinese Room (1980)',
    ageCurrent: (label) => `Ages ${label}`,
    ageChange: 'change',
    keyLabel: (key) => `Key ${key} — uncover a question`,
    typewriterLabel: 'A vintage typewriter. Marked keys open questions.',
    question: {
      heading: (age, key) => `Ages ${age} · key ${key}`,
      missing: 'This question could not be found.',
      pending: 'The recording desk is still being assembled. Soon you will be able to answer aloud.',
      back: 'Return to the typewriter',
    },
  },
  zh: {
    htmlLang: 'zh-Hans',
    docTitle: '人乎？ —— 一间数字中文屋',
    docTitleQuestion: '一个问题 —— 人乎？',
    paper: {
      number: '第 01 号',
      title: '人 乎 ？',
      subtitle: '—— 一间数字中文屋 ——',
      poem: {
        lines: ['不知周之梦为胡蝶与，', '胡蝶之梦为周与？'],
        by: '庄子《齐物论》',
      },
    },
    plate: '自 动 语 法 机',
    langLabel: '语言',
    agePrompt: '开始之前，你几岁了？',
    ageLabel: '年龄',
    instruction: '轻触带有白色描边的按键，开启一个问题。',
    typeEnter: '或者，打出你自己的问题',
    typeInstruction: '用键盘打出你的问题，或轻触打字机上的按键。',
    typeClear: '换一张纸',
    typeDone: '完成',
    typeSaving: '正在收好你的问题……',
    typeSaved: '谢谢，你的问题已经收好了。',
    typeFailed: '暂时没能保存，请再试一次。',
    typeEmpty: '先打出一个问题吧。',
    typeExit: '返回',
    typeInputLabel: '你的问题',
    colophon: '一项装置与研究计划 · 致敬罗尔德·达尔《伟大的自动语法机》（1953）与约翰·塞尔的「中文屋」思想实验（1980）',
    ageCurrent: (label) => `${label} 岁`,
    ageChange: '重新选择',
    keyLabel: (key) => `按键 ${key} —— 开启一个问题`,
    typewriterLabel: '一台老式打字机。带有标记的按键会开启问题。',
    question: {
      heading: (age, key) => `${age} 岁 · 按键 ${key}`,
      missing: '没有找到这个问题。',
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
  return 'en'; // English is the default; 中文 is one click away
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
