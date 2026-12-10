/**
 * Question bank — a pre-experiment survey.
 *
 * These questions are asked before the visitor takes part in the
 * experiment, so they explore how people read, write and picture the
 * writer behind words; none ask the visitor to tell AI-written text from
 * human-written text.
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

const G = 'general', E = 'experiment', K = 'kindergarten', P = 'primary';

export const QUESTIONS = {
  /* ---------------- General (14+) ---------------- */
  q01: { level: G, en: 'When you read something, can you tell who wrote it? How?' },
  q02: { level: G, en: 'Have you ever read about something, like a trip or a food, and then tried it yourself? Was it different from what you imagined?' },
  q03: { level: G, en: 'If a piece of writing makes you feel understood, does it matter who or what wrote it?' },
  q11: { level: G, en: 'What clues do you look for when you try to picture the person behind a piece of writing?' },
  q12: { level: G, en: 'How would you describe the difference between a sentence that sounds right and a sentence that feels true?' },
  q13: { level: G, en: 'What makes a piece of writing stay with you long after you have read it?' },
  q14: { level: G, en: 'How do your own experiences shape the way you understand someone else’s story?' },
  q15: { level: G, en: 'Think of a time words failed you. What were you trying to say, and what got in the way?' },
  q16: { level: G, en: 'What does it mean to you for a writer to “understand” what they have written?' },
  q17: { level: G, en: 'How would you describe your own voice when you write?' },
  q18: { level: G, en: 'What do you notice first when a message seems to come from someone who knows you well?' },
  q19: { level: G, en: 'How do you decide whether to trust what you read?' },
  q20: { level: G, en: 'What role does memory play when you write about something that happened to you?' },
  q21: { level: G, en: 'Tell me about a book, letter or message that changed how you saw something. What made it work?' },
  q22: { level: G, en: 'How would you explain the difference between knowing about something and having experienced it?' },
  q23: { level: G, en: 'What do you think is lost, or gained, when a story is retold by someone else?' },
  q24: { level: G, en: 'How does the way someone writes change your impression of who they are?' },
  q25: { level: G, en: 'What part of writing do you find hardest to put into rules?' },
  q26: { level: G, en: 'When you read a description of a feeling, what makes it seem accurate or inaccurate to you?' },
  q27: { level: G, en: 'How has the way you read changed over the years?' },
  q28: { level: G, en: 'What would you want a reader to know about you from the way you write?' },
  q29: { level: G, en: 'How do you think the purpose of writing changes when anyone, or anything, can produce text quickly?' },
  q30: { level: G, en: 'What makes a piece of writing feel personal rather than general?' },

  /* ---------------- Experiment (14+) ---------------- */
  q04: { level: E, en: 'When you chat with someone you can’t see, what makes you think they are a human?' },
  q05: { level: E, en: 'What kinds of words, mistakes, or tone would make you trust that a message came from a person?' },
  q06: { level: E, en: 'If you could ask one question to find out whether you’re talking to a human or an AI, what would you ask?' },
  q31: { level: E, en: 'What do you pay attention to first when you read a reply from someone you have never met?' },
  q32: { level: E, en: 'How does a person’s writing change when they are tired, rushed or emotional?' },
  q33: { level: E, en: 'What kinds of details in a story make it seem drawn from real life?' },
  q34: { level: E, en: 'How does timing, such as how fast someone replies, affect your sense of who you are talking to?' },
  q35: { level: E, en: 'What would a perfectly written message make you think about its writer?' },
  q36: { level: E, en: 'How do humour and jokes shape your impression of the person writing?' },
  q37: { level: E, en: 'When a reply seems to understand your question, what has it done to give you that impression?' },
  q38: { level: E, en: 'What role does inconsistency play in how you see a writer?' },
  q39: { level: E, en: 'How might you find out whether someone has actually experienced what they describe?' },
  q40: { level: E, en: 'Which topics do you think reveal the most about a person when they write?' },
  q41: { level: E, en: 'How do you feel when a message turns out to come from someone other than who you expected?' },
  q42: { level: E, en: 'Describe a time a message surprised you once you learned who had sent it.' },
  q43: { level: E, en: 'What does “sounding human” mean to you?' },
  q44: { level: E, en: 'What does a person’s choice of words tell you about them?' },
  q45: { level: E, en: 'Which signs of emotion in writing do you find convincing, and which unconvincing?' },
  q46: { level: E, en: 'How do your expectations about a writer shape the way you read their words?' },
  q47: { level: E, en: 'What would you want to know about a writer before deciding whether to trust their advice?' },
  q48: { level: E, en: 'How might someone’s answer to a personal question differ from their answer to a factual one?' },
  q49: { level: E, en: 'When you read an answer to a question, what makes it feel thoughtful?' },
  q50: { level: E, en: 'What makes a conversation feel like a real exchange rather than a series of answers?' },

  /* ---------------- Kindergarten (3–7) ---------------- */
  q07: { level: K, en: 'When a robot says “I am sad,” what do you think is happening?' },
  q08: { level: K, en: 'How could you tell if you were talking to a robot or a person?' },
  q51: { level: K, en: 'What do you think a robot does all day?' },
  q52: { level: K, en: 'How do you know when your friend is happy?' },
  q53: { level: K, en: 'What would you like to ask a robot?' },
  q54: { level: K, en: 'If a robot drew a picture, what do you think it would draw?' },
  q55: { level: K, en: 'What makes a story fun to listen to?' },
  q56: { level: K, en: 'Who tells you stories, and what are your favourite ones about?' },
  q57: { level: K, en: 'What would a robot need to know to play a game with you?' },
  q58: { level: K, en: 'How do you think a talking toy knows what to say?' },
  q59: { level: K, en: 'What is something only you know about yourself?' },
  q60: { level: K, en: 'What do you do when you feel sad?' },
  q61: { level: K, en: 'How would you teach a robot to say hello?' },
  q62: { level: K, en: 'What do you think happens inside a computer when it talks?' },
  q63: { level: K, en: 'What makes someone a good listener?' },
  q64: { level: K, en: 'If you could make up a new word, what would it mean?' },
  q65: { level: K, en: 'What do you think a robot’s voice sounds like, and why?' },
  q66: { level: K, en: 'How can you tell when someone is telling a made-up story?' },
  q67: { level: K, en: 'What would you tell a robot about your favourite food?' },
  q68: { level: K, en: 'How would you describe a person to a robot that has never met one?' },
  q69: { level: K, en: 'What do you like to talk about with your family?' },
  q70: { level: K, en: 'If a robot wrote you a letter, what do you think it would say?' },

  /* ---------------- Primary (8–13) ---------------- */
  q09: { level: P, en: 'How do you think an AI knows about places like the ocean?' },
  q10: { level: P, en: 'Would you feel differently about a story if you found out who wrote it? Why or why not?' },
  q71: { level: P, en: 'How do you think an AI learns new words?' },
  q72: { level: P, en: 'What makes a story feel like it was written just for you?' },
  q73: { level: P, en: 'How would you explain to a younger child what an AI is?' },
  q74: { level: P, en: 'What do you think an AI is doing when it answers your question?' },
  q75: { level: P, en: 'Where do you think the information in an AI’s answers comes from?' },
  q76: { level: P, en: 'How would you describe the difference between remembering something and looking it up?' },
  q77: { level: P, en: 'What makes a piece of writing sound like your own?' },
  q78: { level: P, en: 'If you and an AI each wrote a story about your summer, what would you expect each story to include?' },
  q79: { level: P, en: 'How do you decide whether something you read online is true?' },
  q80: { level: P, en: 'What would you want an AI to understand about being your age?' },
  q81: { level: P, en: 'What happens when someone gets your joke, and what makes that possible?' },
  q82: { level: P, en: 'What makes someone good to talk to?' },
  q83: { level: P, en: 'How would you check whether someone really read a book?' },
  q84: { level: P, en: 'What do you think an AI would need in order to write a poem about the rain?' },
  q85: { level: P, en: 'How would you describe a smell to someone who has never smelled it?' },
  q86: { level: P, en: 'Which questions do you think are the hardest to answer, and why?' },
  q87: { level: P, en: 'When you write a story, where do your ideas come from?' },
  q88: { level: P, en: 'How do you think people will use AI when you are grown up?' },
  q89: { level: P, en: 'What would you put in a message to show it really came from you?' },
  q90: { level: P, en: 'How do you think an AI decides what to say next?' },
};

/** The question's text in `lang`, falling back to English. */
export function questionText(id, lang) {
  const q = QUESTIONS[id];
  return q ? (q[lang] ?? q.en) : null;
}
