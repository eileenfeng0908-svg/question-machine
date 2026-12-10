/**
 * Age groups chosen on the homepage, and which question levels each one
 * draws from (levels are defined in data/questions.js).
 */
import { QUESTIONS } from './questions.js';

export const AGE_GROUPS = [
  { id: '3-7',  label: '3–7',  levels: ['kindergarten'] },
  { id: '8-13', label: '8–13', levels: ['primary'] },
  { id: '14+',  label: '14+',  levels: ['general', 'experiment'] },
];

export function ageGroup(id) {
  return AGE_GROUPS.find((g) => g.id === id) ?? null;
}

/** IDs of every question an age group can be dealt. */
export function questionsFor(ageId) {
  const group = ageGroup(ageId);
  if (!group) return [];
  return Object.keys(QUESTIONS).filter((id) => group.levels.includes(QUESTIONS[id].level));
}
