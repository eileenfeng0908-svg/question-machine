/**
 * GET /api/health — which parts are switched on (no secrets, no data).
 * The question page uses it to decide whether answering is open yet.
 */
import { config } from './_lib/supabase.js';
import { provider } from './_lib/transcribe.js';
import { adminConfigured } from './_lib/admin.js';
import { send } from './_lib/http.js';

export default function handler(req, res) {
  send(res, 200, {
    ok: true,
    storage: config().ready,
    transcription: config().ready && Boolean(provider()),
    admin: adminConfigured(),
  });
}
