/**
 * Marked keys.
 *
 * These keys get the thin white outline once an age group is chosen. They
 * are not tied to particular questions: every press deals the next question
 * from a shuffled deck for the visitor's age group (see assets/js/deck.js).
 *
 * By default the marked keys spell H-U-M-A-N.
 *
 * Key IDs are the legends printed on the keys (see assets/js/typewriter/layout.js):
 * letters 'A'–'Z', digits '0'–'9', punctuation such as ';' or '?'.
 *
 * Optional `hit` tunes the invisible interaction region for one key,
 * in SVG user units (so it scales with the drawing on every screen size):
 *   r  – radius of the circular hit region (default: half the key pitch)
 *   dx – horizontal nudge of the region's centre
 *   dy – vertical nudge of the region's centre
 *
 * Example:  M: { hit: { r: 30, dy: 2 } },
 */
export const MARKED_KEYS = {
  H: {},
  U: {},
  M: {},
  A: {},
  N: {},
};
