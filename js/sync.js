// Sync abstraction — local-first today, one shared database tomorrow.
//
// All three clients (desktop Electron, web PWA, Android Capacitor) run this
// same UI. Data lives locally first (store.js); when a remote is configured
// here, changes are queued offline and pushed to Supabase/Postgres REST,
// and remote changes are pulled by updated_at. See docs/DATABASE.md.
//
// To enable tomorrow: create the Supabase project, run database/schema.sql,
// then fill in SYNC_CONFIG (url + anon key are safe to ship with RLS on)
// and flip enabled: true after login is wired.

export const SYNC_CONFIG = {
  enabled: false,                 // flip after database + auth setup
  provider: 'supabase',
  url: '',                        // e.g. https://<project>.supabase.co
  anonKey: '',                    // public anon key (RLS protects rows)
};

const QUEUE_KEY = 'devservices-trading-journal-sync-queue';
const LAST_SYNC_KEY = 'devservices-trading-journal-last-sync';

export function queueChange(change) {
  // change: { table, op: 'upsert'|'delete', row, at }
  try {
    const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    queue.push({ ...change, at: change.at || new Date().toISOString() });
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-500)));
  } catch { /* storage full/unavailable: local data is still safe in store.js */ }
}

export function pendingChanges() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); }
  catch { return []; }
}

async function rest(path, options = {}, accessToken) {
  const res = await fetch(`${SYNC_CONFIG.url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SYNC_CONFIG.anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Sync ${path} failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

/** Push queued changes, then pull everything newer than last sync.
 *  Conflict strategy: last-write-wins on updated_at; deletes are soft
 *  (deleted_at) so they propagate instead of resurrecting. */
export async function syncNow(accessToken) {
  if (!SYNC_CONFIG.enabled) return { skipped: true, reason: 'remote not configured yet' };
  if (!navigator.onLine) return { skipped: true, reason: 'offline — changes stay queued' };

  const queue = pendingChanges();
  for (const change of queue) {
    await rest(change.table, { method: 'POST', body: JSON.stringify(change.row) }, accessToken);
  }
  localStorage.setItem(QUEUE_KEY, '[]');

  const since = localStorage.getItem(LAST_SYNC_KEY) || '1970-01-01T00:00:00Z';
  const trades = await rest(
    `trades?select=*&updated_at=gt.${encodeURIComponent(since)}&order=updated_at.asc`,
    {}, accessToken);
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
  return { pushed: queue.length, pulledTrades: trades };
}
