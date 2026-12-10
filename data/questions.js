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
 * `en` is shown on the English page, `zh` on the Chinese page.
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
  q01: { level: G, en: 'When you read something, can you tell who wrote it? How?', zh: '读一段文字的时候，你能看出是谁写的吗？你是怎么看出来的？' },
  q02: { level: G, en: 'Have you ever read about something, like a trip or a food, and then tried it yourself? Was it different from what you imagined?', zh: '你有没有读到过某样东西——比如一次旅行、一种食物——后来亲自去体验了？它和你想象的一样吗？' },
  q03: { level: G, en: 'If a piece of writing makes you feel understood, does it matter who or what wrote it?', zh: '如果一段文字让你觉得被理解了，它是谁写的、是什么写的，还重要吗？' },
  q11: { level: G, en: 'What clues do you look for when you try to picture the person behind a piece of writing?', zh: '想象一段文字背后的那个人时，你会寻找哪些线索？' },
  q12: { level: G, en: 'How would you describe the difference between a sentence that sounds right and a sentence that feels true?', zh: '一句“听起来对”的话和一句“让人觉得真”的话，你会怎样描述它们的区别？' },
  q13: { level: G, en: 'What makes a piece of writing stay with you long after you have read it?', zh: '是什么让一段文字在你读完很久之后，仍然留在心里？' },
  q14: { level: G, en: 'How do your own experiences shape the way you understand someone else’s story?', zh: '你自己的经历，怎样影响你理解别人的故事？' },
  q15: { level: G, en: 'Think of a time words failed you. What were you trying to say, and what got in the way?', zh: '想一想你曾经词不达意的时刻。你当时想说什么？是什么挡住了你？' },
  q16: { level: G, en: 'What does it mean to you for a writer to “understand” what they have written?', zh: '对你来说，一个写作者“理解”自己写下的东西，意味着什么？' },
  q17: { level: G, en: 'How would you describe your own voice when you write?', zh: '你会怎样形容自己写作时的声音？' },
  q18: { level: G, en: 'What do you notice first when a message seems to come from someone who knows you well?', zh: '当一条消息像是出自一个很了解你的人，你最先注意到的是什么？' },
  q19: { level: G, en: 'How do you decide whether to trust what you read?', zh: '你怎样决定要不要相信你读到的东西？' },
  q20: { level: G, en: 'What role does memory play when you write about something that happened to you?', zh: '写自己经历过的事情时，记忆扮演着怎样的角色？' },
  q21: { level: G, en: 'Tell me about a book, letter or message that changed how you saw something. What made it work?', zh: '说说一本书、一封信或一条消息，它曾改变你看待某件事的方式。它为什么能做到？' },
  q22: { level: G, en: 'How would you explain the difference between knowing about something and having experienced it?', zh: '你会怎样解释“知道一件事”和“经历过一件事”的区别？' },
  q23: { level: G, en: 'What do you think is lost, or gained, when a story is retold by someone else?', zh: '一个故事被别人重新讲述时，你觉得失去了什么，又多了什么？' },
  q24: { level: G, en: 'How does the way someone writes change your impression of who they are?', zh: '一个人写字的方式，怎样改变你对他是谁的印象？' },
  q25: { level: G, en: 'What part of writing do you find hardest to put into rules?', zh: '写作中的哪一部分，你觉得最难归纳成规则？' },
  q26: { level: G, en: 'When you read a description of a feeling, what makes it seem accurate or inaccurate to you?', zh: '读到一段对某种感受的描写时，是什么让你觉得它准确，或者不准确？' },
  q27: { level: G, en: 'How has the way you read changed over the years?', zh: '这些年来，你阅读的方式发生了怎样的变化？' },
  q28: { level: G, en: 'What would you want a reader to know about you from the way you write?', zh: '你希望读者从你的文字里，了解到关于你的什么？' },
  q29: { level: G, en: 'How do you think the purpose of writing changes when anyone, or anything, can produce text quickly?', zh: '当任何人、任何东西都能很快写出文字时，你觉得写作的意义会怎样改变？' },
  q30: { level: G, en: 'What makes a piece of writing feel personal rather than general?', zh: '是什么让一段文字读起来像私人的，而不是泛泛而谈？' },

  /* ---------------- Experiment (14+) ---------------- */
  q04: { level: E, en: 'When you chat with someone you can’t see, what makes you think they are a human?', zh: '和一个看不见的人聊天时，是什么让你觉得对方是人？' },
  q05: { level: E, en: 'What kinds of words, mistakes, or tone would make you trust that a message came from a person?', zh: '什么样的用词、错误或语气，会让你相信一条消息来自一个人？' },
  q06: { level: E, en: 'If you could ask one question to find out whether you’re talking to a human or an AI, what would you ask?', zh: '如果只能问一个问题，来弄清楚你在和人还是 AI 说话，你会问什么？' },
  q31: { level: E, en: 'What do you pay attention to first when you read a reply from someone you have never met?', zh: '读到一个从未见过的人的回复时，你最先注意的是什么？' },
  q32: { level: E, en: 'How does a person’s writing change when they are tired, rushed or emotional?', zh: '一个人疲惫、匆忙或情绪激动时，他写的字会有什么变化？' },
  q33: { level: E, en: 'What kinds of details in a story make it seem drawn from real life?', zh: '故事里什么样的细节，会让它看起来取材于真实生活？' },
  q34: { level: E, en: 'How does timing, such as how fast someone replies, affect your sense of who you are talking to?', zh: '回复的时机，比如对方回得多快，怎样影响你对聊天对象的感觉？' },
  q35: { level: E, en: 'What would a perfectly written message make you think about its writer?', zh: '一条写得完美无缺的消息，会让你怎样看待写它的人？' },
  q36: { level: E, en: 'How do humour and jokes shape your impression of the person writing?', zh: '幽默和玩笑，怎样影响你对写作者的印象？' },
  q37: { level: E, en: 'When a reply seems to understand your question, what has it done to give you that impression?', zh: '当一条回复看起来读懂了你的问题，它做了什么让你有这种感觉？' },
  q38: { level: E, en: 'What role does inconsistency play in how you see a writer?', zh: '前后不一致，在你看待一个写作者时起着什么作用？' },
  q39: { level: E, en: 'How might you find out whether someone has actually experienced what they describe?', zh: '你可以怎样弄清楚，一个人是否真的经历过他所描述的事情？' },
  q40: { level: E, en: 'Which topics do you think reveal the most about a person when they write?', zh: '你觉得写哪些话题时，最能看出一个人是什么样的？' },
  q41: { level: E, en: 'How do you feel when a message turns out to come from someone other than who you expected?', zh: '当一条消息原来出自一个你没想到的人，你会有什么感受？' },
  q42: { level: E, en: 'Describe a time a message surprised you once you learned who had sent it.', zh: '说说有一次，你得知消息是谁发的之后，感到意外的经历。' },
  q43: { level: E, en: 'What does “sounding human” mean to you?', zh: '“听起来像人”，对你来说意味着什么？' },
  q44: { level: E, en: 'What does a person’s choice of words tell you about them?', zh: '一个人的用词，能告诉你关于他的什么？' },
  q45: { level: E, en: 'Which signs of emotion in writing do you find convincing, and which unconvincing?', zh: '文字里的哪些情感迹象让你信服，哪些不能？' },
  q46: { level: E, en: 'How do your expectations about a writer shape the way you read their words?', zh: '你对一位写作者的预期，怎样影响你读他的文字？' },
  q47: { level: E, en: 'What would you want to know about a writer before deciding whether to trust their advice?', zh: '在决定要不要相信一个人的建议之前，你想先了解他的什么？' },
  q48: { level: E, en: 'How might someone’s answer to a personal question differ from their answer to a factual one?', zh: '一个人回答私人问题和回答事实问题时，答案可能有什么不同？' },
  q49: { level: E, en: 'When you read an answer to a question, what makes it feel thoughtful?', zh: '读到一个问题的回答时，是什么让它显得用心？' },
  q50: { level: E, en: 'What makes a conversation feel like a real exchange rather than a series of answers?', zh: '是什么让一场对话像真正的交流，而不只是一连串的回答？' },

  /* ---------------- Kindergarten (3–7) ---------------- */
  q07: { level: K, en: 'When a robot says “I am sad,” what do you think is happening?', zh: '当一个机器人说“我很难过”的时候，你觉得发生了什么？' },
  q08: { level: K, en: 'How could you tell if you were talking to a robot or a person?', zh: '你怎么知道和你说话的是机器人还是人？' },
  q51: { level: K, en: 'What do you think a robot does all day?', zh: '你觉得机器人一整天都在做什么？' },
  q52: { level: K, en: 'How do you know when your friend is happy?', zh: '你怎么知道你的朋友很开心？' },
  q53: { level: K, en: 'What would you like to ask a robot?', zh: '你想问机器人什么问题？' },
  q54: { level: K, en: 'If a robot drew a picture, what do you think it would draw?', zh: '如果机器人画一幅画，你觉得它会画什么？' },
  q55: { level: K, en: 'What makes a story fun to listen to?', zh: '什么样的故事听起来最好玩？' },
  q56: { level: K, en: 'Who tells you stories, and what are your favourite ones about?', zh: '谁会给你讲故事？你最喜欢的故事讲的是什么？' },
  q57: { level: K, en: 'What would a robot need to know to play a game with you?', zh: '机器人要知道些什么，才能和你一起玩游戏？' },
  q58: { level: K, en: 'How do you think a talking toy knows what to say?', zh: '你觉得会说话的玩具，是怎么知道该说什么的？' },
  q59: { level: K, en: 'What is something only you know about yourself?', zh: '有什么事情，是只有你自己才知道的？' },
  q60: { level: K, en: 'What do you do when you feel sad?', zh: '你难过的时候会做什么？' },
  q61: { level: K, en: 'How would you teach a robot to say hello?', zh: '你会怎么教机器人打招呼？' },
  q62: { level: K, en: 'What do you think happens inside a computer when it talks?', zh: '电脑说话的时候，你觉得它里面发生了什么？' },
  q63: { level: K, en: 'What makes someone a good listener?', zh: '怎样才算是一个会听别人说话的人？' },
  q64: { level: K, en: 'If you could make up a new word, what would it mean?', zh: '如果你能发明一个新词，它会是什么意思？' },
  q65: { level: K, en: 'What do you think a robot’s voice sounds like, and why?', zh: '你觉得机器人的声音听起来是什么样的？为什么？' },
  q66: { level: K, en: 'How can you tell when someone is telling a made-up story?', zh: '你怎么知道有人在讲编出来的故事？' },
  q67: { level: K, en: 'What would you tell a robot about your favourite food?', zh: '你会怎么跟机器人介绍你最喜欢吃的东西？' },
  q68: { level: K, en: 'How would you describe a person to a robot that has never met one?', zh: '有一个机器人从来没见过人，你会怎么向它介绍人是什么样的？' },
  q69: { level: K, en: 'What do you like to talk about with your family?', zh: '你喜欢和家里人聊些什么？' },
  q70: { level: K, en: 'If a robot wrote you a letter, what do you think it would say?', zh: '如果机器人给你写一封信，你觉得信里会说什么？' },

  /* ---------------- Primary (8–13) ---------------- */
  q09: { level: P, en: 'How do you think an AI knows about places like the ocean?', zh: '你觉得 AI 是怎么知道大海这样的地方的？' },
  q10: { level: P, en: 'Would you feel differently about a story if you found out who wrote it? Why or why not?', zh: '如果你知道了一个故事是谁写的，你对它的感觉会不一样吗？为什么？' },
  q71: { level: P, en: 'How do you think an AI learns new words?', zh: '你觉得 AI 是怎么学会新词语的？' },
  q72: { level: P, en: 'What makes a story feel like it was written just for you?', zh: '是什么让一个故事读起来像是专门写给你的？' },
  q73: { level: P, en: 'How would you explain to a younger child what an AI is?', zh: '你会怎样向一个比你小的孩子解释什么是 AI？' },
  q74: { level: P, en: 'What do you think an AI is doing when it answers your question?', zh: 'AI 回答你的问题时，你觉得它在做什么？' },
  q75: { level: P, en: 'Where do you think the information in an AI’s answers comes from?', zh: '你觉得 AI 回答里的信息是从哪里来的？' },
  q76: { level: P, en: 'How would you describe the difference between remembering something and looking it up?', zh: '“记得一件事”和“查到一件事”有什么不同？你会怎么描述？' },
  q77: { level: P, en: 'What makes a piece of writing sound like your own?', zh: '是什么让一段文字听起来像是你自己写的？' },
  q78: { level: P, en: 'If you and an AI each wrote a story about your summer, what would you expect each story to include?', zh: '如果你和 AI 各写一个关于你暑假的故事，你觉得两个故事里分别会有什么？' },
  q79: { level: P, en: 'How do you decide whether something you read online is true?', zh: '你怎样判断网上读到的东西是不是真的？' },
  q80: { level: P, en: 'What would you want an AI to understand about being your age?', zh: '关于你这个年纪的生活，你希望 AI 明白些什么？' },
  q81: { level: P, en: 'What happens when someone gets your joke, and what makes that possible?', zh: '有人听懂你的笑话时，发生了什么？是什么让这成为可能？' },
  q82: { level: P, en: 'What makes someone good to talk to?', zh: '什么样的人和他聊天会很愉快？' },
  q83: { level: P, en: 'How would you check whether someone really read a book?', zh: '你会怎样确认一个人是不是真的读过一本书？' },
  q84: { level: P, en: 'What do you think an AI would need in order to write a poem about the rain?', zh: '你觉得 AI 需要些什么，才能写出一首关于下雨的诗？' },
  q85: { level: P, en: 'How would you describe a smell to someone who has never smelled it?', zh: '你会怎样向一个从没闻过某种气味的人描述它？' },
  q86: { level: P, en: 'Which questions do you think are the hardest to answer, and why?', zh: '你觉得哪些问题最难回答？为什么？' },
  q87: { level: P, en: 'When you write a story, where do your ideas come from?', zh: '你写故事的时候，点子都是从哪里来的？' },
  q88: { level: P, en: 'How do you think people will use AI when you are grown up?', zh: '你觉得等你长大以后，人们会怎样使用 AI？' },
  q89: { level: P, en: 'What would you put in a message to show it really came from you?', zh: '你会在消息里写些什么，来表明它真的是你发的？' },
  q90: { level: P, en: 'How do you think an AI decides what to say next?', zh: '你觉得 AI 是怎样决定接下来要说什么的？' },
};

/** The question's text in `lang` (English if a translation is missing). */
export function questionText(id, lang) {
  const q = QUESTIONS[id];
  return q ? (q[lang] ?? q.en) : null;
}
