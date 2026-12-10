/**
 * Saving to Supabase over its REST API (no client library needed).
 * Every row carries a session ID so one visit's rows can be read together.
 */
import { SUPABASE } from '../../data/supabase.js';

const SESSION_KEY = 'human-perhaps:session';

function sessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem(SESSION_KEY, id); }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

async function insert(table, row) {
  const res = await fetch(`${SUPABASE.url}/rest/v1/${table}`, {
    method: 'POST',
    keepalive: true, // finishes even if the page changes straight after
    headers: {
      apikey: SUPABASE.publishableKey,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ session_id: sessionId(), ...row }),
  });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
}

/** A marked key dealt a question. Fire and forget: never holds up the visitor. */
export function logDealt({ questionId, age, key, lang }) {
  insert('dealt_questions', { question_id: questionId, age_group: age, key, lang })
    .catch((err) => console.warn('[save] could not log the question', err));
}

/** A visitor finished typing their own question. Resolves when it is saved. */
export function saveTyped({ body, age, lang }) {
  return insert('typed_questions', { body: body.trim(), age_group: age || null, lang });
}
