/**
 * The visitor's age group and a shuffled deck of questions for it.
 *
 * Each marked key deals the next card, so no key is tied to a question and
 * nothing repeats until the whole deck has been seen; then it is reshuffled
 * (never starting with the question just shown). State lives in
 * sessionStorage, so it lasts for one visit and resets for the next visitor
 * once the tab is closed.
 */
import { ageGroup, questionsFor } from '../../data/ages.js';

const AGE_KEY = 'human-perhaps:age';
const DECK_KEY = (age) => `human-perhaps:deck:${age}`;
const LAST_KEY = (age) => `human-perhaps:last:${age}`;

const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

export function getAge() {
  const id = store.get(AGE_KEY);
  return ageGroup(id) ? id : null;
}

export function setAge(id) {
  if (id) store.set(AGE_KEY, id);
  else store.del(AGE_KEY);
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deal the next question ID for an age group. */
export function draw(age) {
  const pool = questionsFor(age);
  if (!pool.length) return null;

  let deck;
  try { deck = JSON.parse(store.get(DECK_KEY(age)) ?? '[]'); } catch { deck = []; }
  deck = deck.filter((id) => pool.includes(id)); // drop anything since removed

  if (!deck.length) {
    deck = shuffle(pool);
    const last = store.get(LAST_KEY(age));
    if (deck.length > 1 && deck[0] === last) deck.push(deck.shift());
  }

  const id = deck.shift();
  store.set(DECK_KEY(age), JSON.stringify(deck));
  store.set(LAST_KEY(age), id);
  return id;
}
