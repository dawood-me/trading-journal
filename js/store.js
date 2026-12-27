// Persistence layer: Electron file bridge when available, localStorage on web.
import { SYNC_CONFIG, queueChange } from './sync.js';

const KEY = 'devservices-trading-journal-v1';

export const defaultState = () => ({
  trades: [],
  reviews: {}, // 'YYYY-MM-DD' -> { reflection, goals }
  sessions: {}, // 'YYYY-MM-DD' -> seconds
  meta: { lastBackupAt: null, onboardingDismissed: false },
  settings: {
    startingBalance: 5000,
    currency: '$',
    defaultRiskPct: 1,
    leverage: 100,
    traderName: 'Dawood',
    // Risk guardrails (0 = off) + monthly goal
    dailyLossLimit: 0,
    maxTradesPerDay: 0,
    maxRiskPctPerTrade: 2,
    monthlyGoal: 0,
  },
});

let state = defaultState();
let saveTimer = null;

export function getState() { return state; }

export async function loadState() {
  try {
    if (window.journalBridge?.load) {
      const data = await window.journalBridge.load();
      if (data) state = merge(data);
    } else {
      const raw = localStorage.getItem(KEY);
      if (raw) state = merge(JSON.parse(raw));
    }
  } catch { /* corrupted data -> start clean, never crash */ }
  return state;
}

function merge(data) {
  const d = defaultState();
  return {
    trades: Array.isArray(data.trades) ? data.trades : [],
    reviews: data.reviews && typeof data.reviews === 'object' ? data.reviews : {},
    sessions: data.sessions && typeof data.sessions === 'object' ? data.sessions : {},
    meta: { ...d.meta, ...(data.meta && typeof data.meta === 'object' ? data.meta : {}) },
    settings: { ...d.settings, ...(data.settings || {}) },
  };
}

export function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      if (window.journalBridge?.save) await window.journalBridge.save(state);
      else localStorage.setItem(KEY, JSON.stringify(state));
      // When the shared database is enabled, queue a sync marker so the
      // change reaches desktop/web/APK. No-op while local-only.
      if (SYNC_CONFIG.enabled) queueChange({ table: 'trades', op: 'upsert', row: { _snapshotAt: new Date().toISOString() } });
    } catch (e) { console.error('Save failed', e); }
  }, 150);
}

export function replaceState(data) {
  state = merge(data);
  saveState();
  return state;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
