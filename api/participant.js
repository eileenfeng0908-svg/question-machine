/**
 * POST /api/participant  { participant_id, participant_group?, interface_lang, consent_version }
 *
 * Records informed consent and creates the pseudonymous participant.
 * Nothing about a participant is stored before this succeeds.
 */
import { insert, select, isDuplicate } from './_lib/supabase.js';
import { route, send, fail, isUuid, limit, ipKey, GROUPS, LANGS } from './_lib/http.js';
import { CONSENT_VERSION } from '../data/consent.js';

export default route(['POST'], async (req, res, body) => {
  const { participant_id: id, participant_group: group, interface_lang: lang, consent_version: version } = body;
  if (!isUuid(id)) fail(400, 'bad_participant');
  if (group != null && !GROUPS.includes(group)) fail(400, 'bad_group');
  if (!LANGS.includes(lang)) fail(400, 'bad_lang');
  if (version !== CONSENT_VERSION) fail(409, 'consent_outdated', 'Please read the current consent text.');

  await limit(`consent:ip:${ipKey(req)}`, 120, 3600);

  try {
    await insert('participants', {
      id,
      participant_group: group ?? null,
      interface_lang: lang,
      consent_given: true,
      consent_version: version,
    });
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    const rows = await select('participants', `id=eq.${id}&select=consent_given`);
    if (!rows?.[0]?.consent_given) throw err;
  }
  send(res, 200, { ok: true, participant_id: id, consent_version: version });
});
