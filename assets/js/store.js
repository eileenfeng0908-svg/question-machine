/**
 * The visit log: which question each marked key dealt, written straight to
 * the existing `dealt_questions` table (insert-only for the website).
 * Logged only after the participant has given consent, under their
 * pseudonymous ID. Answers and recordings go through /api instead.
 */
import { SUPABASE } from '../../data/supabase.js';
import { participant } from './participant.js';

export function logDealt({ questionId, age, key, lang }) {
  const p = participant();
  if (!p) return; // nothing is recorded before consent
  fetch(`${SUPABASE.url}/rest/v1/dealt_questions`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: SUPABASE.publishableKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ session_id: p.id, participant_id: p.id, question_id: questionId, age_group: age, key, lang }),
  }).catch((err) => console.warn('[log] could not log the question', err));
}
