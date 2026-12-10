/**
 * Key → question mapping.
 *
 * Keys listed here become interactive: they get the thin white outline,
 * respond to hover, and open their question when pressed. Every other key
 * on the typewriter stays purely illustrative.
 *
 * Key IDs are the legends printed on the keys (see assets/js/typewriter/layout.js):
 * letters 'A'–'Z', digits '0'–'9', punctuation such as ';' or '?'.
 *
 * Optional `hit` tunes the invisible interaction region for one key,
 * in SVG user units (the illustration's own coordinate space, so it scales
 * with the drawing on every screen size):
 *   r  – radius of the circular hit region (default: half the key pitch)
 *   dx – horizontal nudge of the region's centre
 *   dy – vertical nudge of the region's centre
 *
 * Example:  K: { question: 'q07', hit: { r: 30, dy: 2 } },
 */
export const ACTIVE_KEYS = {
  W: { question: 'q01' },
  R: { question: 'q02' },
  T: { question: 'q03' },
  Y: { question: 'q10' },
  I: { question: 'q04' },
  A: { question: 'q05' },
  H: { question: 'q06' },
  K: { question: 'q07' },
  M: { question: 'q08' },
  N: { question: 'q09' },
};

/** Look up which key opens a given question (used by the question page). */
export function keyForQuestion(questionId) {
  return Object.keys(ACTIVE_KEYS).find((k) => ACTIVE_KEYS[k].question === questionId) ?? null;
}
