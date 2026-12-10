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
    typeDone: 'done, review it',
    typeEmpty: 'Type a question first.',
    typeExit: 'back',
    typeInputLabel: 'Your question',
    colophon: 'An installation & research project · after Roald Dahl, “The Great Automatic Grammatizator” (1953) & John Searle, the Chinese Room (1980)',
    ageCurrent: (label) => `Ages ${label}`,
    ageChange: 'change',
    keyLabel: (key) => `Key ${key} — uncover a question`,
    typewriterLabel: 'A vintage typewriter. Marked keys open questions.',
    question: {
      heading: (age, key) => (key ? `Ages ${age} · key ${key}` : `Ages ${age}`),
      missing: 'This question could not be found.',
      pending: 'The recording desk is still being assembled. Soon you will be able to answer aloud.',
      back: 'Return to the typewriter',
    },
    answer: {
      speakAnswer: 'Speak your answer',
      writeAnswer: 'Write your answer',
      speakQuestion: 'Speak your question',
      writeQuestion: 'Write your question',
      listen: 'Listen to the question',
      stopListening: 'Stop the question audio',
      record: 'Start recording',
      stopRecording: 'Stop recording',
      pause: 'pause',
      resume: 'resume',
      rerecord: 'delete and record again',
      idle: 'Press the key to begin recording.',
      asking: 'Asking to use your microphone…',
      recording: 'Recording',
      paused: 'Paused',
      recorded: 'Recorded. You can listen back below.',
      maxReached: 'Ten minutes is the longest recording; it has been stopped and kept.',
      micDenied: 'The microphone was not allowed. You can allow it in your browser’s settings, or write your answer instead.',
      micMissing: 'No microphone was found. You can write your answer instead.',
      micBusy: 'The microphone is being used by something else. Close it there, or write your answer instead.',
      micFailed: 'The microphone could not be started. You can try again, or write your answer instead.',
      micInsecure: 'Recording needs a secure (https) connection.',
      micUnsupported: 'This browser cannot record audio. Please write your answer instead.',
      uploading: 'Keeping your recording safe…',
      uploadFailed: 'The recording could not be uploaded. It is still here; please try again.',
      retry: 'try again',
      transcribing: 'Writing down what you said…',
      transcriptLabel: 'What the machine heard. Correct anything it got wrong:',
      transcribeFailed: 'Your words could not be written down just now. You can try again, or send your recording as it is.',
      transcribeOff: 'Automatic transcription is not switched on yet. Your recording will still be kept.',
      writeLabel: 'Your answer',
      writeLabelQuestion: 'Your question',
      writePlaceholder: 'Write here…',
      draftKept: 'Your draft is kept on this device until you send it.',
      submit: 'Submit',
      reviewLead: 'Read it over before you send it.',
      reviewRecording: 'Your recording',
      reviewTranscript: 'Your words',
      send: 'Send',
      edit: 'keep editing',
      sending: 'Sending…',
      sendFailed: 'It could not be sent just now. Nothing is lost; please try again.',
      needAnswer: 'Write something first.',
      needRecording: 'Record something first.',
      waitUpload: 'Wait a moment while the recording is kept.',
      declined: 'Answering is closed for this visit, as you chose. You can still read every question.',
      reconsider: 'read the consent again',
      closed: 'The recording desk is still being assembled. Soon you will be able to answer here.',
      code: (c) => `Visit code ${c}`,
    },
    own: {
      docTitle: 'Your own question — Human, Perhaps',
      meta: 'A question of your own',
      lead: 'Ask a question of your own. It will be kept with the others; no machine will answer it.',
    },
    thanks: {
      docTitle: 'Kept — Human, Perhaps',
      title: 'Kept.',
      response: 'Thank you. Your answer is now part of the archive.',
      question: 'Thank you. Your question is now part of the archive.',
      home: 'Return to the typewriter',
      another: 'Answer another question',
      ask: 'Submit your own question',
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
    typeDone: '完成，去检查',
    typeEmpty: '先打出一个问题吧。',
    typeExit: '返回',
    typeInputLabel: '你的问题',
    colophon: '一项装置与研究计划 · 致敬罗尔德·达尔《伟大的自动语法机》（1953）与约翰·塞尔的「中文屋」思想实验（1980）',
    ageCurrent: (label) => `${label} 岁`,
    ageChange: '重新选择',
    keyLabel: (key) => `按键 ${key} —— 开启一个问题`,
    typewriterLabel: '一台老式打字机。带有标记的按键会开启问题。',
    question: {
      heading: (age, key) => (key ? `${age} 岁 · 按键 ${key}` : `${age} 岁`),
      missing: '没有找到这个问题。',
      pending: '录音台仍在组装中。不久之后，你就可以开口作答。',
      back: '回到打字机',
    },
    answer: {
      speakAnswer: '语音回答',
      writeAnswer: '文字回答',
      speakQuestion: '说出你的问题',
      writeQuestion: '写下你的问题',
      listen: '听这个问题',
      stopListening: '停止播放问题',
      record: '开始录音',
      stopRecording: '停止录音',
      pause: '暂停',
      resume: '继续',
      rerecord: '删除并重新录音',
      idle: '按下这个键，开始录音。',
      asking: '正在请求使用麦克风……',
      recording: '正在录音',
      paused: '已暂停',
      recorded: '录好了，可以在下面回听。',
      maxReached: '录音最长十分钟，已自动停止并保存。',
      micDenied: '没有获得麦克风权限。你可以在浏览器设置中允许，或改为文字回答。',
      micMissing: '没有找到麦克风。你可以改为文字回答。',
      micBusy: '麦克风正被其他程序占用。请先关闭它，或改为文字回答。',
      micFailed: '麦克风没能启动。你可以再试一次，或改为文字回答。',
      micInsecure: '录音需要安全（https）连接。',
      micUnsupported: '这个浏览器不能录音，请改为文字回答。',
      uploading: '正在保存你的录音……',
      uploadFailed: '录音没能上传。录音还在，请再试一次。',
      retry: '再试一次',
      transcribing: '正在把你说的话转成文字……',
      transcriptLabel: '机器听到的内容。如有错误，请直接修改：',
      transcribeFailed: '暂时没能转成文字。你可以再试一次，也可以直接提交录音。',
      transcribeOff: '自动转写暂未开启，你的录音仍会被保存。',
      writeLabel: '你的回答',
      writeLabelQuestion: '你的问题',
      writePlaceholder: '在这里写下……',
      draftKept: '提交之前，草稿会保存在这台设备上。',
      submit: '提交',
      reviewLead: '提交之前，再读一遍。',
      reviewRecording: '你的录音',
      reviewTranscript: '你的文字',
      send: '确认提交',
      edit: '继续修改',
      sending: '正在提交……',
      sendFailed: '暂时没能提交，内容都还在，请再试一次。',
      needAnswer: '请先写下一些内容。',
      needRecording: '请先录一段音。',
      waitUpload: '请稍等，录音正在保存。',
      declined: '按照你的选择，这次参观不开放作答。你仍然可以阅读每一个问题。',
      reconsider: '重新阅读知情同意',
      closed: '录音台仍在组装中。不久之后，你就可以在这里作答。',
      code: (c) => `参与编号 ${c}`,
    },
    own: {
      docTitle: '你自己的问题 —— 人乎？',
      meta: '你自己的问题',
      lead: '提一个你自己的问题。它会和其他问题一起被收藏，不会有机器来回答它。',
    },
    thanks: {
      docTitle: '已收好 —— 人乎？',
      title: '已收好。',
      response: '谢谢。你的回答已经成为档案的一部分。',
      question: '谢谢。你的问题已经成为档案的一部分。',
      home: '回到打字机',
      another: '再回答一个问题',
      ask: '提出你自己的问题',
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
