/**
 * Question bank.
 *
 * Each question has a stable ID (used in URLs: question.html?q=q04), a level
 * (which decides which age groups see it — see data/ages.js) and its text.
 * Add `zh` beside `en` to give a question its Chinese wording; until then the
 * Chinese interface shows the English text.
 */
export const LEVELS = {
  general:      { en: 'General',      zh: '通用' },
  experiment:   { en: 'Experiment',   zh: '实验' },
  kindergarten: { en: 'Kindergarten', zh: '幼儿' },
  primary:      { en: 'Primary',      zh: '小学' },
};

export const QUESTIONS = {
  // General
  q01: { level: 'general', en: 'When you read something, can you tell who wrote it? How?' },
  q02: { level: 'general', en: 'Have you ever read about something, like a trip or a food, and then tried it yourself? Was it different from what you imagined?' },
  q03: { level: 'general', en: 'If a piece of writing makes you feel understood, does it matter who or what wrote it?' },

  // Experiment specific
  q04: { level: 'experiment', en: 'When you chat with someone you can’t see, what makes you think they are a human?' },
  q05: { level: 'experiment', en: 'What kinds of words, mistakes, or tone would make you trust that a message came from a person?' },
  q06: { level: 'experiment', en: 'If you could ask one question to find out whether you’re talking to a human or an AI, what would you ask?' },

  // Kindergarten
  q07: { level: 'kindergarten', en: 'When a robot says “I am sad,” what do you think is happening?' },
  q08: { level: 'kindergarten', en: 'How could you tell if you were talking to a robot or a person?' },

  // Primary
  q09: { level: 'primary', en: 'How do you think an AI knows about places like the ocean?' },
  q10: { level: 'primary', en: 'Would you feel differently about a story if you found out who wrote it? Why or why not?' },
};

/** The question's text in `lang`, falling back to English. */
export function questionText(id, lang) {
  const q = QUESTIONS[id];
  return q ? (q[lang] ?? q.en) : null;
}
