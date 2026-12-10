/**
 * Talking to the site's own server functions (/api/*) and uploading
 * recordings straight to Supabase Storage with a one-time signed URL.
 */
import { SUPABASE } from '../../data/supabase.js';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

export async function post(path, body) {
  let res;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'offline', 'No connection');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new ApiError(res.status, data.error || 'error', data.message);
  return data;
}

let healthPromise = null;
/** Which parts of the backend are switched on (cached for the visit). */
export function health() {
  healthPromise ??= fetch('/api/health', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { storage: false, transcription: false }))
    .catch(() => ({ storage: false, transcription: false }));
  return healthPromise;
}

/** PUT the recording to the signed URL the server issued. */
export async function uploadRecording(uploadUrl, blob, mimeType) {
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', new Blob([blob], { type: mimeType }), 'recording');
  let res;
  try {
    res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { apikey: SUPABASE.publishableKey, 'x-upsert': 'true' },
      body: form,
    });
  } catch {
    throw new ApiError(0, 'offline', 'No connection');
  }
  if (!res.ok) throw new ApiError(res.status, 'upload_failed', await res.text().catch(() => ''));
}
