import {
  INSTRUMENTS, num, lotSize, pnlCalc, riskReward, pipsCalc, compound,
  drawdownRecovery, marginEstimate, breakevenWinRate, expectancyR,
  tradeAutoPnl, tradeRR, computeStats, fmtMoney, fmtSigned, fmtLot,
  CHECKLIST_ITEMS, plannedRisk, rMultiple, rDistribution, pnlByWeekday, pnlByHour,
  playbookStats, tagStats, periodSummary, disciplineScore, guardrailStatus, parseTradesCsv,
  tradeInsights, tiltStatus, backupHealth, stateSizeKb, performanceRatios,
} from './calc.js';
import { loadState, getState, saveState, replaceState, uid, todayKey } from './store.js';
import { lineChart, barChart, donut } from './charts.js';
import { APP_VERSION } from './version.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = () => getState();
const cur = () => S().settings.currency || '$';
const money = (v) => fmtMoney(v, cur());
const signed = (v) => fmtSigned(v, cur());
const MARKETS = ['Forex', 'Crypto', 'Commodities', 'PSX', 'Indices', 'Stocks'];
const EMOTIONS = ['Calm', 'Confident', 'Fearful', 'Greedy', 'FOMO', 'Revenge', 'Bored', 'Disciplined'];
const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];

let view = 'dashboard';
let editingId = null;      // trade being edited in form
let selectedId = null;     // trade shown in detail panel
let filters = { q: '', market: 'All', result: 'All', month: '' };
let calcTab = 'lot';
let formDraft = null;      // unsaved form values survive re-renders

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`; el.textContent = msg;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), 3400);
}
function confirmModal(title, body, confirmLabel = 'Delete') {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal" role="alertdialog" aria-modal="true" aria-label="${esc(title)}">
      <h3>${esc(title)}</h3><p class="muted">${esc(body)}</p>
      <div class="actions"><button class="btn" id="m-cancel">Cancel</button>
      <button class="btn btn-danger" id="m-ok">${esc(confirmLabel)}</button></div></div></div>`;
    const done = (v) => { $('#modal-root').innerHTML = ''; prevFocus?.focus?.(); resolve(v); };
    $('#m-cancel').focus();
    $('#m-cancel').onclick = () => done(false);
    $('#m-ok').onclick = () => done(true);
    $('.modal-back').onclick = (e) => { if (e.target.classList.contains('modal-back')) done(false); };
  });
}

/* ---------------- session timer + clock ----------------
   Manual Start (Dawood's call — no auto-start). The pill shows this
   session's elapsed time; today's total sits small under the clock.
   Elapsed time is checkpointed into sessions[day] every 15s, on pause,
   and when the page hides/closes; checkpointing advances swStart by the
   seconds just saved, so nothing is ever counted twice. */
let swRunning = false, swStarted = false, swStart = 0, swRunStart = 0, swBase = 0, swDay = '', swLastPersist = 0;
const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function sessionSecondsToday() {
  const saved = S().sessions[todayKey()] || 0;
  if (!swRunning) return saved;
  const now = Date.now();
  // Live segment portion that belongs to today (handles running past midnight).
  const from = swDay === todayKey() ? swStart : new Date().setHours(0, 0, 0, 0);
  return saved + Math.max(0, Math.floor((now - from) / 1000));
}
const fmtDur = (s) => [s / 3600, (s % 3600) / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
function checkpointSession() {
  if (!swRunning) return;
  const now = Date.now();
  let cursor = swStart;
  // Attribute each stretch to its own calendar day.
  while (cursor < now) {
    const d = new Date(cursor);
    const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    const segEnd = Math.min(now, midnight);
    const secs = Math.floor((segEnd - cursor) / 1000);
    if (secs > 0) {
      const k = keyOf(d);
      S().sessions[k] = (S().sessions[k] || 0) + secs;
      cursor += secs * 1000;
    }
    if (segEnd === midnight && cursor < now) cursor = midnight;
    else break;
  }
  swStart = cursor;
  swDay = todayKey();
  swLastPersist = now;
  saveState();
}
function tickClock() {
  const now = new Date();
  $('#live-clock').textContent = now.toLocaleTimeString('en-GB');
  $('#live-date').textContent = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  if (swRunning && Date.now() - swLastPersist >= 15000) checkpointSession();
  $('#sw-display').textContent = fmtDur(swBase + (swRunning ? Math.floor((Date.now() - swRunStart) / 1000) : 0));
  $('#sw-today').textContent = `today ${fmtDur(sessionSecondsToday())}`;
}
function setStopwatchUI() {
  $('#sw-btn').textContent = swRunning ? 'Pause' : swStarted ? 'Resume' : 'Start';
  $('#sw-btn').setAttribute('aria-pressed', String(swRunning));
  $('#session-box')?.classList.toggle('running', swRunning);
}
function startStopwatch() {
  if (swRunning) return;
  swRunning = true;
  swStarted = true;
  swStart = Date.now();
  swRunStart = swStart;
  swDay = todayKey();
  swLastPersist = swStart;
  setStopwatchUI();
  tickClock();
}
function toggleStopwatch() {
  if (!swRunning) { startStopwatch(); return; }
  checkpointSession();
  swBase += Math.floor((Date.now() - swRunStart) / 1000);
  swRunning = false;
  setStopwatchUI();
  tickClock();
  toast(`Session paused — ${fmtDur(sessionSecondsToday())} focused today`, 'ok');
}

/* ---------------- shared bits ---------------- */
const ICONS = {
  chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5 9 12l3.5 3L20 7.5"/><path d="M14.5 7.5H20V13"/></svg>',
  journal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8.5 3v18"/><path d="M12 8h4.5M12 12h4.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21.5h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3Z"/></svg>',
};
const starSvg = (on) => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/></svg>`;
const starRow = (rating) => `<span class="star-row">${[1, 2, 3, 4, 5].map((n) => starSvg(rating >= n)).join('')}</span>`;

function sparkline(points) {
  const pts = (points || []).filter((v) => Number.isFinite(v));
  if (pts.length < 2) return '';
  const w = 76, h = 26, pad = 2;
  const min = Math.min(...pts, 0), max = Math.max(...pts, 0);
  const span = max - min || 1;
  const step = (w - pad * 2) / (pts.length - 1);
  const coords = pts.map((v, i) =>
    `${(pad + i * step).toFixed(1)},${(h - pad - ((v - min) / span) * (h - pad * 2)).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const cls = last > 0 ? 'pos' : last < 0 ? 'neg' : 'flat';
  return `<svg class="spark ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${coords}"/></svg>`;
}

/* opts: { delta: percent number (or preformatted string), spark: [numbers] } */
function kpi(label, value, sub = '', cls = '', opts = {}) {
  const { delta = null, spark = null } = opts || {};
  let deltaHtml = '';
  if (typeof delta === 'number' && Number.isFinite(delta)) {
    const kind = delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'flat';
    const arrow = delta > 0 ? '▲' : delta < 0 ? '▼' : '■';
    deltaHtml = `<span class="delta ${kind}">${arrow} ${delta > 0 ? '+' : ''}${delta.toFixed(1)}%</span>`;
  } else if (delta) {
    deltaHtml = `<span class="delta ${String(delta).trim().startsWith('-') ? 'neg' : 'pos'}">${esc(delta)}</span>`;
  }
  const sparkHtml = spark ? sparkline(spark) : '';
  return `<div class="kpi${sparkHtml ? ' has-spark' : ''}">
    <div class="kpi-top"><div class="label">${label}</div>${deltaHtml}</div>
    <div class="value ${cls}">${value}</div>
    ${sub ? `<div class="sub">${sub}</div>` : ''}${sparkHtml}</div>`;
}
function emptyState(title, body, actions = '', icon = 'chart') {
  return `<div class="card empty"><div class="empty-ico">${ICONS[icon] || ICONS.chart}</div><h3>${title}</h3><p>${body}</p><div class="actions">${actions}</div></div>`;
}
function breakdownRows(map) {
  const entries = Object.entries(map).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  if (!entries.length) return '<p class="muted">No data yet.</p>';
  const max = Math.max(...entries.map(([, v]) => Math.abs(v)), 1);
  return entries.map(([k, v]) => `<div class="bbar"><span class="bbar-label" title="${esc(k)}">${esc(k)}</span>
    <div class="track"><div class="fill ${v < 0 ? 'neg' : ''}" style="width:${(Math.abs(v) / max) * 100}%"></div></div>
    <span class="val ${v >= 0 ? 'pos' : 'neg'}">${signed(v)}</span></div>`).join('');
}
function groupPnl(trades, keyFn) {
  const map = {};
  for (const t of trades) {
    if (t.status === 'OPEN' || num(t.pnl) === null) continue;
    const k = keyFn(t) || '—';
    map[k] = (map[k] || 0) + num(t.pnl);
  }
  return map;
}
function dailyPnl(trades, days = 14) {
  const map = groupPnl(trades, (t) => (t.closeTime || t.openTime || t.createdAt || '').slice(0, 10));
  return Object.entries(map).sort().slice(-days).map(([label, value]) => ({ label, value }));
}
function insightBanner(trades, s) {
  let text;
  if (!s.count) {
    text = 'No closed trades yet — log your first trade and DCT Trade Journal will start spotting your patterns: strongest market, best mindset, streaks.';
  } else {
    const bestOf = (map) => Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    const market = bestOf(groupPnl(trades, (t) => t.market));
    const emotion = bestOf(groupPnl(trades, (t) => t.emotion));
    const bits = [];
    if (market && market[1] > 0) bits.push(`<b>${esc(market[0])}</b> is your strongest market so far (<b class="pos">${signed(market[1])}</b>)`);
    if (emotion && emotion[1] > 0 && emotion[0] !== '—') bits.push(`you trade best feeling <b>${esc(String(emotion[0]).toLowerCase())}</b> (<b class="pos">${signed(emotion[1])}</b>)`);
    if (Math.abs(s.currentStreak) >= 2) {
      bits.push(s.currentStreak > 0
        ? `you are on a <b class="pos">${s.currentStreak}-win streak</b> — protect it, do not chase`
        : `you are on a <b class="neg">${Math.abs(s.currentStreak)}-loss streak</b> — consider smaller size until it turns`);
    } else {
      bits.push(`win rate is <b>${s.winRate.toFixed(0)}%</b> across <b>${s.count}</b> closed trades, expectancy <b class="${s.expectancy >= 0 ? 'pos' : 'neg'}">${signed(s.expectancy)}</b> per trade`);
    }
    const joined = bits.join('; ');
    text = (joined.startsWith('<') ? joined : joined.charAt(0).toUpperCase() + joined.slice(1)) + '.';
  }
  return `<div class="insight"><div class="insight-ico">${ICONS.bulb}</div>
    <div><div class="insight-eyebrow">Insight</div><p>${text}</p></div></div>`;
}

/* Risk guardrail banner: red when a limit is hit, amber when close. */
function guardrailBanner(trades) {
  const g = guardrailStatus(trades, S().settings);
  const lines = [];
  let severity = '';
  if (g.lossLimitHit) {
    severity = 'hit';
    lines.push(`<p><b>Daily loss limit hit — stop trading.</b> Today is <b class="neg">${signed(g.todayPnl)}</b> against your ${money(g.dailyLossLimit)} limit. Close the platform; tomorrow is a new day.</p>`);
  } else if (g.dailyLossLimit > 0 && g.todayPnl < 0 && -g.todayPnl >= g.dailyLossLimit * 0.75) {
    severity = 'warn';
    lines.push(`<p><b>Approaching your daily loss limit.</b> Today is <b class="neg">${signed(g.todayPnl)}</b> of ${money(g.dailyLossLimit)} — only ${money(g.lossRemaining)} of room left.</p>`);
  }
  if (g.tradesLimitHit) {
    severity = 'hit';
    lines.push(`<p><b>Max trades reached today (${g.tradesToday}/${g.maxTradesPerDay}) — step away.</b> Overtrading is how good days turn red.</p>`);
  } else if (g.maxTradesPerDay > 0 && g.tradesRemaining === 1) {
    if (!severity) severity = 'warn';
    lines.push(`<p><b>One trade left today</b> (${g.tradesToday}/${g.maxTradesPerDay} used) — make it an A+ setup or skip it.</p>`);
  }
  if (!lines.length) return '';
  return `<div class="guardrail ${severity}">
    <div class="guardrail-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19Z"/><path d="M12 10v4.5M12 17.5h.01"/></svg></div>
    <div><div class="guardrail-eyebrow">Risk guardrail</div>${lines.join('')}</div></div>`;
}

function disciplineKpi(trades) {
  const d = disciplineScore(trades);
  return kpi('Discipline score',
    d.score === null ? '—' : d.score.toFixed(0) + '%',
    d.total ? `${d.disciplined}/${d.total} trades full checklist, no violation${d.violations ? ` · ${d.violations} violation(s)` : ''}`
      : 'tick the pre-trade checklist to start',
    d.score === null ? '' : d.score >= 80 ? 'pos' : d.score >= 50 ? 'amber' : 'neg');
}

function monthlyGoalCard(trades) {
  const g = guardrailStatus(trades, S().settings);
  if (!g.monthlyGoal) return '';
  const pct = g.goalProgressPct;
  const width = Math.max(0, Math.min(100, pct));
  const cls = g.goalHit ? 'done' : g.monthPnl < 0 ? 'behind' : '';
  return `<div class="kpi">
    <div class="kpi-top"><div class="label">Monthly goal</div>
      <span class="delta ${pct >= 0 ? 'pos' : 'neg'}">${pct >= 0 ? '+' : ''}${pct.toFixed(0)}%</span></div>
    <div class="value ${g.monthPnl >= 0 ? 'pos' : 'neg'}">${signed(g.monthPnl)}</div>
    <div class="sub">${g.goalHit ? `goal of ${money(g.monthlyGoal)} reached — protect it`
      : `${money(g.goalRemaining)} to go of ${money(g.monthlyGoal)} this month`}</div>
    <div class="goal-track"><div class="goal-fill ${cls}" style="width:${width}%"></div></div>
  </div>`;
}

/* Ordered signed bars (weekday/hour/R buckets keep their natural order). */
function orderedBars(entries) {
  const max = Math.max(...entries.map((e) => Math.abs(e.value)), 1);
  return entries.map((e) => `<div class="bbar"><span class="bbar-label" title="${esc(e.label)}">${esc(e.label)}</span>
    <div class="track"><div class="fill ${e.value < 0 ? 'neg' : 'pos-fill'}" style="width:${(Math.abs(e.value) / max) * 100}%"></div></div>
    <span class="val ${e.value >= 0 ? 'pos' : 'neg'}">${e.display}</span></div>`).join('');
}

function screenshotGallery(trades) {
  const shots = trades.filter((t) => t.screenshot)
    .sort((a, b) => String(b.openTime || b.createdAt).localeCompare(String(a.openTime || a.createdAt)));
  if (!shots.length) return '';
  return `<div class="section-head"><h2>Chart gallery</h2><span class="muted">${shots.length} screenshot(s) · click to open the trade</span></div>
  <div class="card"><div class="gallery">
    ${shots.map((t) => {
      const pnl = num(t.pnl);
      return `<button type="button" class="gallery-item" data-trade="${t.id}">
        <img src="${t.screenshot}" alt="Chart for ${esc(t.symbol)}" loading="lazy" />
        <span class="gallery-cap"><span><span class="sym">${esc(t.symbol)}</span>
          <span class="when">${esc((t.openTime || t.createdAt || '').slice(0, 10))}</span></span>
          ${pnl === null ? '<span class="pnl-pill flat">—</span>'
            : `<span class="pnl-pill ${pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'flat'}">${signed(pnl)}</span>`}
        </span></button>`;
    }).join('')}
  </div></div>`;
}

/* Current-month P&L calendar heatmap (Mon-Sun). Pure function of trades. */
function calendarHeatmap(trades, refDate = new Date()) {
  const year = refDate.getFullYear(), month = refDate.getMonth();
  const byDay = {};
  for (const t of trades) {
    if (t.status === 'OPEN' || num(t.pnl) === null) continue;
    const key = (t.closeTime || t.openTime || t.createdAt || '').slice(0, 10);
    const [y, m] = key.split('-').map(Number);
    if (y !== year || m !== month + 1) continue;
    const day = Number(key.slice(8, 10));
    if (!byDay[day]) byDay[day] = { pnl: 0, n: 0 };
    byDay[day].pnl += num(t.pnl); byDay[day].n += 1;
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
  const maxAbs = Math.max(0, ...Object.values(byDay).map((d) => Math.abs(d.pnl)));
  const monthName = refDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const monthTotal = Object.values(byDay).reduce((a, d) => a + d.pnl, 0);
  const compact = (v) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${cur()}${Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push('<div class="cal-cell blank"></div>');
  for (let day = 1; day <= daysInMonth; day++) {
    const d = byDay[day];
    let cls = '';
    if (d && d.pnl !== 0 && maxAbs > 0) {
      const strong = Math.abs(d.pnl) >= maxAbs * 0.5;
      cls = d.pnl > 0 ? (strong ? 'win-strong' : 'win') : (strong ? 'loss-strong' : 'loss');
    }
    cells.push(`<div class="cal-cell ${cls}${day === refDate.getDate() ? ' today' : ''}"${d ? ` title="${day} ${monthName}: ${signed(d.pnl)} · ${d.n} trade(s)"` : ''}>
      <span class="cal-date">${day}</span>
      ${d ? `<span class="cal-pnl">${compact(d.pnl)}</span><span class="cal-trades">${d.n} trade${d.n === 1 ? '' : 's'}</span>` : ''}
    </div>`);
  }
  return `<div class="card">
    <div class="cal-head"><h3>P&amp;L calendar</h3><span class="muted">${monthName}</span>
      <span class="cal-month-total">Month <b class="${monthTotal >= 0 ? 'pos' : 'neg'}">${signed(monthTotal)}</b></span></div>
    <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}${cells.join('')}</div>
    <div class="cal-legend">
      <span class="sw sw-win"><i></i>Profit day</span>
      <span class="sw sw-loss"><i></i>Loss day</span>
      <span class="sw sw-flat"><i></i>No trades</span>
      <span>Deeper colour = bigger day · ring = today</span>
    </div>
  </div>`;
}

function renderSideStats() {
  const s = computeStats(S().trades);
  const today = S().trades.filter((t) => (t.closeTime || t.openTime || '').slice(0, 10) === todayKey() && num(t.pnl) !== null);
  const todayPnl = today.reduce((a, t) => a + num(t.pnl), 0);
  $('#side-stats').innerHTML = `
    <div class="side-stats-head">Overview</div>
    <div class="row"><span class="muted">Total PnL</span><b class="${s.totalPnl >= 0 ? 'pos' : 'neg'}">${signed(s.totalPnl)}</b></div>
    <div class="row"><span class="muted">Today</span><b class="${todayPnl >= 0 ? 'pos' : 'neg'}">${signed(todayPnl)}</b></div>
    <div class="row"><span class="muted">Win rate</span><b>${s.count ? s.winRate.toFixed(0) + '%' : '—'}</b></div>
    <div class="row"><span class="muted">Trades</span><b>${s.count}${s.openCount ? ` <span class="amber">(${s.openCount} open)</span>` : ''}</b></div>`;
}


/* v1.3.0: tilt meter, deterministic insights, first-run checklist */
function tiltCard(trades) {
  const t = tiltStatus(trades, S().settings);
  return `<div class="card tilt tilt-${t.level}" role="status" aria-label="Tilt meter ${t.score} of 100, ${esc(t.label)}">
    <div class="tilt-head"><h3>Tilt meter</h3><span class="tilt-score num">${t.score}<small>/100</small></span></div>
    <div class="tilt-track"><div class="tilt-fill" style="width:${t.score}%"></div></div>
    <p class="tilt-label">${esc(t.label)}</p>
    <p class="muted tilt-reasons">${t.reasons.length ? esc(t.reasons.join(' · ')) : 'No warning signs today. Follow the checklist on every entry.'}</p>
  </div>`;
}
function insightsGrid(trades) {
  const items = tradeInsights(trades, 4);
  if (!items.length) return '';
  return `<div class="section-head"><h2>What your data says</h2><span class="muted">deterministic insights · minimum samples only</span></div>
  <div class="grid insights-grid">${items.map(i=>`<article class="card insight-card ${i.kind}">
    <div class="insight-kind">${i.kind}</div><h3>${esc(i.title)}</h3><p>${esc(i.detail)}</p>
    <div class="insight-value num ${i.value>=0?'pos':'neg'}">${signed(i.value)}</div></article>`).join('')}</div>`;
}
function onboardingCard(trades) {
  if (trades.length || S().meta?.onboardingDismissed) return '';
  const steps = [
    ['Set balance & risk','Settings → starting balance, default risk %, daily loss limit.','settings'],
    ['Size before you enter','Calculator → lot size from risk %, not gut feel.','calculator'],
    ['Log or import trades','Journal → new trade with checklist, or import MT4/MT5 CSV in Settings.','journal'],
    ['Review every day','Daily Review → reflection + tomorrow\'s goals.','review'],
  ];
  return `<div class="card onboarding"><div class="onboarding-head"><div>
    <div class="insight-eyebrow">Start here</div><h3>Your first session in four steps</h3></div>
    <button class="btn btn-small" id="dismiss-onboarding" aria-label="Dismiss getting started">Dismiss</button></div>
    <ol class="onboarding-steps">${steps.map(([t,d,v],i)=>`<li><span class="step-num">${i+1}</span>
      <div><b>${t}</b><p>${d}</p></div><button class="btn btn-small" data-go="${v}">Open</button></li>`).join('')}</ol></div>`;
}
function dataHealthCard() {
  const h = backupHealth(S().meta?.lastBackupAt, S().trades.length);
  return `<div class="data-health ${h.status}"><div><b>Data safety</b><p>${esc(h.label)} · journal size ≈ ${stateSizeKb(S())} KB</p></div>
    <span class="health-dot" aria-hidden="true"></span></div>`;
}

/* ---------------- Dashboard ---------------- */
function viewDashboard() {
  const trades = S().trades;
  const s = computeStats(trades);
  const balance = S().settings.startingBalance + s.totalPnl;
  const recent = [...trades].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);
  const name = S().settings.traderName || 'Trader';
  return `
  <div class="hero${s.count ? ' compact' : ''}">
    <div class="hero-eyebrow">DCT Trade Journal · by DevServices</div>
    <h2>${s.count ? `Assalam-o-Alaikum, ${esc(name)}` : 'Trade. Journal. <span class="outline">Improve.</span>'}</h2>
    ${s.count ? '' : `<p>Assalam-o-Alaikum ${esc(name)} — plan the trade, size the position, log the result, review the lesson. Discipline compounds.</p>`}
    <div class="actions">
      <button class="btn btn-solid" data-go="journal" data-new="1">+ Log a trade</button>
      <button class="btn" data-go="calculator">Position calculator</button>
      <button class="btn" data-go="review">Daily review</button>
    </div>
  </div>
  ${onboardingCard(trades)}
  ${guardrailBanner(trades)}
  ${insightBanner(trades, s)}
  ${tiltCard(trades)}
  <div class="grid kpis">
    ${kpi('Account balance', money(balance), `started ${money(S().settings.startingBalance)}`)}
    ${kpi('Total PnL', signed(s.totalPnl), `${s.count} closed trades`, s.totalPnl >= 0 ? 'pos' : 'neg', { delta: S().settings.startingBalance > 0 ? (s.totalPnl / S().settings.startingBalance) * 100 : null, spark: [0, ...s.curve.map((p) => p.equity)] })}
    ${kpi('Win rate', s.count ? s.winRate.toFixed(1) + '%' : '—', `${s.wins}W · ${s.losses}L`)}
    ${kpi('Profit factor', s.count ? (s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2)) : '—', `expectancy ${signed(s.expectancy)}/trade`)}
    ${monthlyGoalCard(trades)}
    ${disciplineKpi(trades)}
    ${kpi('Current streak', s.currentStreak ? `${Math.abs(s.currentStreak)} ${s.currentStreak > 0 ? 'wins' : 'losses'}` : '—', `best ${s.bestWinStreak}W · worst ${s.bestLossStreak}L`, s.currentStreak > 0 ? 'pos' : s.currentStreak < 0 ? 'neg' : '')}
    ${kpi('Max drawdown', money(s.maxDrawdown), 'peak-to-trough (closed)')}
  </div>
  <div class="two-col" style="margin-top:18px">
    <div class="card"><h3>Equity curve <span class="muted">cumulative PnL</span></h3><canvas class="chart" id="dash-curve"></canvas></div>
    <div class="card"><h3>Win / loss</h3><canvas class="donut" id="dash-donut"></canvas>
      <p class="muted" style="text-align:center;font-size:13px">Avg win <b class="pos">${signed(s.avgWin)}</b> · Avg loss <b class="neg">${signed(s.avgLoss)}</b></p></div>
  </div>
  ${insightsGrid(trades)}
  <div style="margin-top:16px">${calendarHeatmap(trades)}</div>
  <div class="section-head"><h2>Recent trades</h2><div class="spacer"></div>
    <button class="btn btn-small" data-go="journal">View journal</button></div>
  ${recent.length ? `<div class="card table-card">${tradesTable(recent)}</div>`
    : emptyState('No trades logged yet', 'Log your first trade, or explore with sample data you can delete anytime.',
      `<button class="btn btn-gradient" data-go="journal" data-new="1">Log first trade</button>
       <button class="btn" id="load-sample">Load sample data</button>`)}`;
}

function tradesTable(trades) {
  return `<div class="table-wrap"><table><thead><tr>
    <th>Date</th><th>Symbol</th><th>Dir</th><th class="num">Lot</th>
    <th class="hide-m num">Entry → Exit</th><th class="num">R:R</th><th class="num hide-m">Result R</th><th class="num">PnL</th><th>Status</th></tr></thead><tbody>
    ${trades.map((t) => {
      const rr = tradeRR(t);
      const pnl = num(t.pnl);
      const initials = String(t.symbol || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
      return `<tr class="clickable" data-trade="${t.id}" tabindex="0" aria-label="Open ${esc(t.symbol)} trade detail">
      <td class="muted">${esc((t.openTime || t.createdAt || '').slice(0, 10))}</td>
      <td><div class="sym-cell"><span class="sym-avatar">${esc(initials)}</span>
        <span><span class="sym-name">${esc(t.symbol)}</span><br/><span class="sym-sub">${esc(t.market)}</span></span></div></td>
      <td><span class="badge ${t.direction === 'SHORT' ? 'short' : 'long'}">${esc(t.direction)}</span></td>
      <td class="num">${esc(t.lot ?? '—')}</td>
      <td class="hide-m mono num">${esc(t.entry ?? '—')} → ${esc(t.exit ?? '—')}</td>
      <td class="num">${rr ? '1:' + rr.toFixed(2) : '—'}</td>
      <td class="num hide-m">${(() => { const r = rMultiple(t); return r === null ? '—' : `<span class="${r >= 0 ? 'pos' : 'neg'}">${r >= 0 ? '+' : ''}${r.toFixed(2)}R</span>`; })()}</td>
      <td class="num">${pnl === null ? '<span class="pnl-pill flat">—</span>'
        : `<span class="pnl-pill ${pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'flat'}">${signed(pnl)}</span>`}</td>
      <td><span class="badge ${t.status === 'OPEN' ? 'open' : 'closed'}">${esc(t.status)}</span></td></tr>`;
    }).join('')}
  </tbody></table></div>`;
}

/* ---------------- Journal ---------------- */
function filteredTrades() {
  return [...S().trades]
    .sort((a, b) => String(b.openTime || b.createdAt).localeCompare(String(a.openTime || a.createdAt)))
    .filter((t) => {
      if (filters.market !== 'All' && t.market !== filters.market) return false;
      if (filters.month && !(t.openTime || t.createdAt || '').startsWith(filters.month)) return false;
      if (filters.result === 'Wins' && !(num(t.pnl) > 0)) return false;
      if (filters.result === 'Losses' && !(num(t.pnl) < 0)) return false;
      if (filters.result === 'Open' && t.status !== 'OPEN') return false;
      if (filters.q) {
        const hay = `${t.symbol} ${t.setup} ${t.tags} ${t.emotion} ${t.explanation}`.toLowerCase();
        if (!hay.includes(filters.q.toLowerCase())) return false;
      }
      return true;
    });
}

function viewJournal() {
  const list = filteredTrades();
  const sel = S().trades.find((t) => t.id === selectedId);
  return `
  <div class="toolbar">
    <input class="search" id="f-q" placeholder="Search symbol, setup, tag, emotion…" value="${esc(filters.q)}" />
    <select id="f-market"><option>All</option>${MARKETS.map((m) => `<option ${filters.market === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
    <select id="f-result">${['All', 'Wins', 'Losses', 'Open'].map((r) => `<option ${filters.result === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
    <input type="month" id="f-month" value="${esc(filters.month)}" title="Filter by month" />
    <button class="btn btn-gradient" id="new-trade">+ New trade</button>
  </div>
  <div class="journal-layout">
    <div>
      ${list.length ? `<div class="card table-card">${tradesTable(list)}</div>
        <p class="muted" style="margin-top:10px;font-size:13px">${list.length} trade(s) · click a row for detail</p>`
      : emptyState(S().trades.length ? 'No trades match your filters' : 'Your journal is empty',
          S().trades.length ? 'Try widening the search or clearing filters.' : 'Log your first trade — future you will thank present you.',
          S().trades.length ? '<button class="btn" id="clear-filters">Clear filters</button>'
            : '<button class="btn btn-gradient" id="new-trade-2">Log first trade</button> <button class="btn" id="load-sample">Load sample data</button>',
          S().trades.length ? 'search' : 'journal')}
      <div id="form-slot" style="margin-top:18px"></div>
    </div>
    <div id="detail-slot">${sel ? tradeDetail(sel) : `<div class="card empty"><div class="empty-ico">${ICONS.journal}</div><h3>No trade selected</h3><p>Select a trade to see its full story — plan, psychology and lessons.</p></div>`}</div>
  </div>`;
}

function tradeDetail(t) {
  const rr = tradeRR(t);
  const risk = plannedRisk(t);
  const rMult = rMultiple(t);
  const hasChecklist = t.checklist && typeof t.checklist === 'object'
    && CHECKLIST_ITEMS.some(([k]) => typeof t.checklist[k] === 'boolean');
  const checkedCount = hasChecklist ? CHECKLIST_ITEMS.filter(([k]) => t.checklist[k]).length : 0;
  const row = (k, v) => `<div class="row"><span class="k">${k}</span><span>${v}</span></div>`;
  const note = (title, v) => v ? `<div class="note-block"><h4>${title}</h4><p>${esc(v)}</p></div>` : '';
  return `<div class="card">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <h3 style="margin:0;font-size:19px">${esc(t.symbol)}</h3>
      <span class="badge ${t.direction === 'SHORT' ? 'short' : 'long'}">${esc(t.direction)}</span>
      <span class="badge ${t.status === 'OPEN' ? 'open' : 'closed'}">${esc(t.status)}</span>
      ${t.ruleViolation ? '<span class="badge violation">Rule violation</span>' : ''}
      <span style="margin-left:auto" class="${num(t.pnl) >= 0 ? 'pos' : 'neg'}"><b style="font-size:19px">${t.pnl === '' || t.pnl == null ? '—' : signed(num(t.pnl))}</b></span>
    </div>
    <div class="detail-rows" style="margin-top:12px">
      ${row('Market', esc(t.market))}${row('Setup', esc(t.setup || '—'))}${row('Timeframe', esc(t.timeframe || '—'))}
      ${row('Opened', esc((t.openTime || '').replace('T', ' ') || '—'))}
      ${row('Closed', esc((t.closeTime || '').replace('T', ' ') || '—'))}
      ${row('Lot size', esc(t.lot ?? '—'))}
      ${row('Entry / Exit', `<span class="mono">${esc(t.entry ?? '—')} / ${esc(t.exit ?? '—')}</span>`)}
      ${row('SL / TP', `<span class="mono">${esc(t.sl ?? '—')} / ${esc(t.tp ?? '—')}</span>`)}
      ${row('Planned R:R', rr ? '1 : ' + rr.toFixed(2) : '—')}
      ${row('Planned risk', risk === null ? '—' : money(risk))}
      ${row('Result (R)', rMult === null ? '—' : `<span class="${rMult >= 0 ? 'pos' : 'neg'}"><b>${rMult >= 0 ? '+' : ''}${rMult.toFixed(2)}R</b></span>`)}
      ${row('Emotion', esc(t.emotion || '—'))}
      ${row('Execution rating', t.rating ? starRow(t.rating) : '—')}
      ${row('Tags', esc(t.tags || '—'))}
    </div>
    ${hasChecklist ? `<div class="note-block"><h4>Pre-trade checklist · ${checkedCount}/${CHECKLIST_ITEMS.length}</h4>
      <div class="check-summary">${CHECKLIST_ITEMS.map(([key, label]) =>
        `<div class="row ${t.checklist[key] ? 'done' : 'missed'}"><span class="tick">${t.checklist[key] ? '✓' : '✗'}</span>${label}</div>`).join('')}
      </div></div>`
      : `<div class="note-block"><h4>Pre-trade checklist</h4><p class="muted">Not recorded for this trade.</p></div>`}
    ${note('Explanation', t.explanation)}${note('Doubts', t.doubts)}
    ${note('Mistakes', t.mistakes)}${note('Lessons', t.lessons)}
    ${t.screenshot ? `<img class="screenshot" src="${t.screenshot}" alt="Chart screenshot" />` : ''}
    <div style="display:flex;gap:10px;margin-top:18px">
      <button class="btn btn-gradient" id="edit-trade">Edit</button>
      <button class="btn btn-danger" id="delete-trade">Delete</button>
    </div>
  </div>`;
}

const blankTrade = () => ({
  id: uid(), symbol: 'XAUUSD', market: 'Forex', direction: 'LONG', status: 'CLOSED',
  openTime: new Date().toISOString().slice(0, 16), closeTime: '', lot: '', entry: '', exit: '',
  sl: '', tp: '', pnl: '', pnlManual: false, setup: '', timeframe: 'M15', emotion: 'Calm',
  rating: 0, explanation: '', doubts: '', mistakes: '', lessons: '', tags: '', screenshot: '',
  checklist: Object.fromEntries(CHECKLIST_ITEMS.map(([k]) => [k, false])),
  ruleViolation: false,
  createdAt: new Date().toISOString(),
});

function field(label, inner, errId = '') {
  return `<div class="field"><label>${label}</label>${inner}${errId ? `<span class="err" id="${errId}"></span>` : ''}</div>`;
}
const inp = (id, val, attrs = '') => `<input id="${id}" value="${esc(val ?? '')}" ${attrs} />`;

function tradeForm(t) {
  const seg = (id, opts, val, cls = () => '') => `<div class="seg" id="${id}">${opts.map((o) =>
    `<button type="button" data-val="${o}" class="${val === o ? 'active ' + cls(o) : ''}">${o}</button>`).join('')}</div>`;
  return `<form class="card" id="trade-form" novalidate>
    <h3>${editingId ? 'Edit trade' : 'Log a trade'} <span class="muted">plan · execute · review</span></h3>
    <div class="form-grid">
      <div class="form-section">Trade</div>
      ${field('Symbol', inp('t-symbol', t.symbol, 'placeholder="XAUUSD" autocomplete="off" list="symbol-list" spellcheck="false"') +
        `<datalist id="symbol-list">${[...new Set([...Object.keys(INSTRUMENTS), ...S().trades.map((x) => x.symbol).filter(Boolean)])].map((s) => `<option value="${esc(s)}">`).join('')}</datalist>`, 'e-symbol')}
      ${field('Market', `<select id="t-market">${MARKETS.map((m) => `<option ${t.market === m ? 'selected' : ''}>${m}</option>`).join('')}</select>`)}
      ${field('Direction', seg('t-direction', ['LONG', 'SHORT'], t.direction, (o) => o.toLowerCase()))}
      ${field('Status', seg('t-status', ['OPEN', 'CLOSED'], t.status))}
      ${field('Open time', inp('t-open', t.openTime, 'type="datetime-local"'))}
      ${field('Close time', inp('t-close', t.closeTime, 'type="datetime-local"'))}
      <div class="form-section">Execution — prices &amp; risk</div>
      ${field('Lot size', inp('t-lot', t.lot, 'type="number" step="0.01" inputmode="decimal" min="0" placeholder="0.10"'), 'e-lot')}
      ${field('Entry price', inp('t-entry', t.entry, 'type="number" step="any" inputmode="decimal" placeholder="2650.00"'))}
      ${field('Exit price', inp('t-exit', t.exit, 'type="number" step="any" inputmode="decimal" placeholder="2660.00"'))}
      ${field('Stop loss', inp('t-sl', t.sl, 'type="number" step="any" inputmode="decimal"'))}
      ${field('Take profit', inp('t-tp', t.tp, 'type="number" step="any" inputmode="decimal"'))}
      ${field(`PnL (${cur()}) — blank = auto`, inp('t-pnl', t.pnl, 'type="number" step="any" inputmode="decimal" placeholder="auto"'))}
      <div class="form-section">Review — setup &amp; psychology</div>
      ${field('Setup / strategy', inp('t-setup', t.setup, 'placeholder="Breakout, OB, FVG…"'))}
      ${field('Timeframe', `<select id="t-tf">${TIMEFRAMES.map((x) => `<option ${t.timeframe === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
      ${field('Emotion', `<select id="t-emotion">${EMOTIONS.map((x) => `<option ${t.emotion === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
      ${field('Execution rating', `<div class="stars" id="t-stars">${[1, 2, 3, 4, 5].map((n) =>
        `<button type="button" data-n="${n}" class="${t.rating >= n ? 'on' : ''}" aria-label="${n} star${n === 1 ? '' : 's'}">${starSvg(t.rating >= n)}</button>`).join('')}</div>`)}
      <div class="field wide"><label>Pre-trade checklist — be honest, this is your discipline score</label>
        <div class="checklist">
          ${CHECKLIST_ITEMS.map(([key, label]) => `<label class="check-item">
            <input type="checkbox" data-check="${key}" ${t.checklist?.[key] ? 'checked' : ''} />${label}</label>`).join('')}
          <label class="check-item violation">
            <input type="checkbox" id="t-violation" ${t.ruleViolation ? 'checked' : ''} />I broke my rules on this trade</label>
        </div>
      </div>
      <div class="field wide"><label>Live check</label><div id="t-live" class="muted" style="padding:6px 0">Enter entry, exit and lot to preview PnL and R:R.</div></div>
      ${field('Explanation — why this trade?', `<textarea id="t-explanation" placeholder="Bias, confluence, plan…">${esc(t.explanation)}</textarea>`)}
      ${field('Doubts', `<textarea id="t-doubts" placeholder="What felt uncertain?">${esc(t.doubts)}</textarea>`)}
      ${field('Mistakes', `<textarea id="t-mistakes" placeholder="Be honest — this is where growth is.">${esc(t.mistakes)}</textarea>`)}
      ${field('Lessons', `<textarea id="t-lessons" placeholder="One rule for next time.">${esc(t.lessons)}</textarea>`)}
      ${field('Tags (comma separated)', inp('t-tags', t.tags, 'placeholder="news, asia, a+ setup"'))}
      <div class="field"><label>Chart screenshot</label>
        <div class="drop" id="t-drop">${t.screenshot ? 'Screenshot attached — click to replace' : 'Click to attach chart screenshot'}</div>
        ${t.screenshot ? `<img class="screenshot" src="${t.screenshot}" alt="Chart" />` : ''}
      </div>
    </div>
    <div class="form-actions">
      <button type="submit" class="btn btn-gradient">${editingId ? 'Save changes' : 'Save trade'}</button>
      <button type="button" class="btn" id="t-cancel">Cancel</button>
      <span class="muted" style="align-self:center;font-size:12.5px"><span class="kbd">Ctrl</span>+<span class="kbd">S</span> to save</span>
    </div>
  </form>`;
}

function readForm(base) {
  const segVal = (id, fallback) => $(`#${id} button.active`)?.dataset.val || fallback;
  return {
    ...base,
    symbol: $('#t-symbol').value.trim().toUpperCase(),
    market: $('#t-market').value,
    direction: segVal('t-direction', base.direction),
    status: segVal('t-status', base.status),
    openTime: $('#t-open').value, closeTime: $('#t-close').value,
    lot: num($('#t-lot').value), entry: num($('#t-entry').value), exit: num($('#t-exit').value),
    sl: num($('#t-sl').value), tp: num($('#t-tp').value),
    pnl: num($('#t-pnl').value), pnlManual: $('#t-pnl').value.trim() !== '',
    setup: $('#t-setup').value.trim(), timeframe: $('#t-tf').value, emotion: $('#t-emotion').value,
    rating: $$('#t-stars button.on').length,
    explanation: $('#t-explanation').value, doubts: $('#t-doubts').value,
    mistakes: $('#t-mistakes').value, lessons: $('#t-lessons').value,
    tags: $('#t-tags').value.trim(),
    checklist: Object.fromEntries(CHECKLIST_ITEMS.map(([key]) =>
      [key, $(`[data-check="${key}"]`)?.checked ?? false])),
    ruleViolation: $('#t-violation')?.checked ?? false,
    screenshot: formDraft?.screenshot ?? base.screenshot ?? '',
  };
}

function openTradeForm(trade) {
  editingId = trade && S().trades.some((t) => t.id === trade.id) ? trade.id : null;
  formDraft = { ...(trade || blankTrade()) };
  const slot = $('#form-slot');
  if (!slot) { view = 'journal'; render(); return openTradeForm(trade); }
  slot.innerHTML = tradeForm(formDraft);
  slot.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  wireTradeForm();
}

function wireTradeForm() {
  const form = $('#trade-form');
  $$('.seg button', form).forEach((b) => b.onclick = () => {
    $$('button', b.parentElement).forEach((x) => x.classList.remove('active', 'long', 'short'));
    b.classList.add('active');
    if (b.dataset.val === 'LONG') b.classList.add('long');
    if (b.dataset.val === 'SHORT') b.classList.add('short');
    liveCheck();
  });
  $$('#t-stars button', form).forEach((b) => b.onclick = () => {
    const n = Number(b.dataset.n);
    $$('#t-stars button', form).forEach((x) => x.classList.toggle('on', Number(x.dataset.n) <= n));
  });
  const liveCheck = () => {
    const t = readForm(formDraft);
    const auto = tradeAutoPnl(t), rr = tradeRR(t);
    const risk = plannedRisk(t);
    const balance = S().settings.startingBalance + computeStats(S().trades).totalPnl;
    const riskPct = risk !== null && balance > 0 ? (risk / balance) * 100 : null;
    const maxRiskPct = num(S().settings.maxRiskPctPerTrade) || 0;
    $('#t-live').innerHTML =
      `Auto PnL: <b class="${auto >= 0 ? 'pos' : 'neg'}">${auto === null ? '— (unknown instrument or missing prices)' : signed(auto)}</b>` +
      ` &nbsp;·&nbsp; Planned R:R: <b>${rr ? '1 : ' + rr.toFixed(2) : '—'}</b>` +
      (rr ? ` &nbsp;·&nbsp; Breakeven win rate: <b>${breakevenWinRate(rr).toFixed(1)}%</b>` : '') +
      (risk !== null
        ? ` &nbsp;·&nbsp; Planned risk: <b>${money(risk)}</b>${riskPct !== null ? ` (${riskPct.toFixed(2)}% of balance)` : ''}`
        : '') +
      (riskPct !== null && maxRiskPct > 0 && riskPct > maxRiskPct
        ? `<span class="risk-warn">Planned risk ${riskPct.toFixed(2)}% exceeds your ${maxRiskPct}% max per trade — reduce lot size or tighten the stop.</span>`
        : '');
  };
  form.addEventListener('input', liveCheck);
  liveCheck();
  $('#t-drop').onclick = () => pickFile('image/*', (dataUrl) => {
    formDraft = readForm(formDraft); formDraft.screenshot = dataUrl;
    $('#form-slot').innerHTML = tradeForm(formDraft); wireTradeForm();
  });
  $('#t-cancel').onclick = () => { $('#form-slot').innerHTML = ''; editingId = null; formDraft = null; };
  form.onsubmit = (e) => {
    e.preventDefault();
    const t = readForm(formDraft);
    let ok = true;
    const setErr = (id, msg) => { const el = $(id); if (el) { el.textContent = msg; el.closest('.field')?.classList.toggle('invalid', !!msg); } if (msg) ok = false; };
    setErr('#e-symbol', t.symbol ? '' : 'Symbol is required');
    setErr('#e-lot', t.lot === null || t.lot > 0 ? '' : 'Lot must be > 0');
    if (!ok) { toast('Fix the highlighted fields', 'err'); return; }
    if (!t.pnlManual) { const auto = tradeAutoPnl(t); if (auto !== null) t.pnl = Math.round(auto * 100) / 100; }
    if (t.status === 'CLOSED' && !t.closeTime) t.closeTime = new Date().toISOString().slice(0, 16);
    const idx = S().trades.findIndex((x) => x.id === t.id);
    if (idx >= 0) S().trades[idx] = t; else S().trades.push(t);
    selectedId = t.id; editingId = null; formDraft = null;
    saveState(); render();
    toast(idx >= 0 ? 'Trade updated' : 'Trade logged — well done journaling it', 'ok');
  };
}

function pickFile(accept, onDataUrl, asText = false) {
  const picker = $('#file-picker');
  picker.accept = accept; picker.value = '';
  picker.onchange = () => {
    const file = picker.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onDataUrl(reader.result, file);
    if (asText) reader.readAsText(file); else reader.readAsDataURL(file);
  };
  picker.click();
}

/* ---------------- Calculator ---------------- */
const pairChips = (id, active) => `<div class="chips" id="${id}">${Object.keys(INSTRUMENTS).map((p) =>
  `<button type="button" class="chip ${p === active ? 'active' : ''}" data-val="${p}">${p}</button>`).join('')}</div>`;
const dirSeg = (id, val = 'BUY') => `<div class="seg" id="${id}">
  <button type="button" data-val="BUY" class="${val === 'BUY' ? 'active long' : ''}">BUY / LONG</button>
  <button type="button" data-val="SELL" class="${val === 'SELL' ? 'active short' : ''}">SELL / SHORT</button></div>`;
const resRows = (rows) => `<div class="result-rows">${rows.map(([k, v, cls = '']) =>
  `<div class="row ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;

function viewCalculator() {
  const tabs = [['lot', 'Lot Size'], ['pnl', 'P&L'], ['rr', 'Risk : Reward'], ['pips', 'Pips'], ['tools', 'Growth Tools']];
  return `
  <div class="seg" id="calc-tabs" style="max-width:720px;margin-bottom:18px">
    ${tabs.map(([id, label]) => `<button data-val="${id}" class="${calcTab === id ? 'active' : ''}">${label}</button>`).join('')}
  </div>
  <div id="calc-body"></div>`;
}

function calcShell(formHtml, resultTitle) {
  return `<div class="calc-layout">
    <form class="card" id="calc-form" novalidate><h3>Inputs</h3>${formHtml}
      <div class="calc-error" id="calc-err"></div>
      <button class="btn btn-gradient" type="submit" style="margin-top:6px">Calculate</button>
    </form>
    <div class="card"><h3>${resultTitle}</h3><div id="calc-result"><p class="muted">Fill the inputs and hit Calculate — results update instantly, no guessing your size ever again.</p></div></div>
  </div>`;
}

function wireCalcCommon(onCalc) {
  $$('.chips .chip').forEach((c) => c.onclick = () => {
    $$('.chip', c.parentElement).forEach((x) => x.classList.remove('active'));
    c.classList.add('active'); onCalc(false);
  });
  $$('#calc-form .seg button').forEach((b) => b.onclick = () => {
    $$('button', b.parentElement).forEach((x) => x.classList.remove('active', 'long', 'short'));
    b.classList.add('active', b.dataset.val === 'BUY' ? 'long' : 'short'); onCalc(false);
  });
  $('#calc-form').addEventListener('input', () => onCalc(false));
  $('#calc-form').onsubmit = (e) => { e.preventDefault(); onCalc(true); };
  onCalc(false);
}
const chipVal = (id) => $(`#${id} .chip.active`)?.dataset.val || 'XAUUSD';
const segVal2 = (id) => $(`#${id} button.active`)?.dataset.val || 'BUY';
const val = (id) => num($(`#${id}`)?.value);

function renderCalcBody() {
  $$('#calc-tabs button').forEach((b) => b.onclick = () => { calcTab = b.dataset.val; render(); });
  const body = $('#calc-body');
  const st = S().settings;
  if (calcTab === 'lot') {
    body.innerHTML = calcShell(`
      ${field('Instrument', pairChips('c-pair', 'XAUUSD'))}
      <div class="form-grid" style="margin-top:16px">
        ${field('Direction', dirSeg('c-dir'))}
        ${field(`Balance (${cur()})`, inp('c-balance', st.startingBalance, 'type="number" step="any" inputmode="decimal"'))}
        <div class="field"><label>Risk %</label>${inp('c-risk', st.defaultRiskPct, 'type="number" step="any" inputmode="decimal"')}
          <div class="preset-row">${[0.25, 0.5, 1, 2, 3].map((r) => `<button type="button" class="chip" data-risk="${r}">${r}%</button>`).join('')}</div></div>
        ${field('Entry price (optional)', inp('c-entry', '', 'type="number" step="any" inputmode="decimal" placeholder="2650.00"'))}
        ${field('Stop loss — price or pips', inp('c-sl', '', 'type="number" step="any" inputmode="decimal" placeholder="2645 or 50"'))}
        ${field('Take profit — price or pips', inp('c-tp', '', 'type="number" step="any" inputmode="decimal" placeholder="2660 or 100"'))}
        ${field('Leverage (margin est.)', inp('c-lev', st.leverage, 'type="number" step="any" inputmode="decimal"'))}
      </div>`, 'Position size');
    $$('[data-risk]').forEach((b) => b.onclick = () => { $('#c-risk').value = b.dataset.risk; calcLot(true); });
    wireCalcCommon(calcLot);
  } else if (calcTab === 'pnl') {
    body.innerHTML = calcShell(`
      ${field('Instrument', pairChips('c-pair', 'XAUUSD'))}
      <div class="form-grid" style="margin-top:16px">
        ${field('Direction', dirSeg('c-dir'))}
        ${field('Lot size', inp('c-lot', '0.10', 'type="number" step="any" inputmode="decimal"'))}
        ${field('Entry price', inp('c-entry', '', 'type="number" step="any" inputmode="decimal"'))}
        ${field('Exit price', inp('c-exit', '', 'type="number" step="any" inputmode="decimal"'))}
        ${field('…or signed pips', inp('c-pips', '', 'type="number" step="any" inputmode="decimal" placeholder="+50 / -30"'))}
      </div>`, 'Profit / Loss');
    wireCalcCommon(() => {
      const r = pnlCalc({ pair: chipVal('c-pair'), direction: segVal2('c-dir'), lot: val('c-lot'), entry: val('c-entry'), exit: val('c-exit'), pips: val('c-pips') });
      showCalc(r, () => resRows([
        ['Distance', `${r.pips >= 0 ? '+' : ''}${r.pips.toFixed(1)} pips`],
        ['$ per pip', money(r.perPip)],
        ['Profit / Loss', `<span class="${r.pnl >= 0 ? 'pos' : 'neg'}">${signed(r.pnl)}</span>`, 'hero-row'],
      ]));
    });
  } else if (calcTab === 'rr') {
    body.innerHTML = calcShell(`
      ${field('Instrument', pairChips('c-pair', 'XAUUSD'))}
      <div class="form-grid" style="margin-top:16px">
        ${field('Direction', dirSeg('c-dir'))}
        ${field('Entry price (optional)', inp('c-entry', '', 'type="number" step="any" inputmode="decimal"'))}
        ${field('Stop loss — price or pips', inp('c-sl', '', 'type="number" step="any" inputmode="decimal"'))}
        ${field('Take profit — price or pips', inp('c-tp', '', 'type="number" step="any" inputmode="decimal"'))}
        ${field('Lot size (optional)', inp('c-lot', '', 'type="number" step="any" inputmode="decimal"'))}
      </div>`, 'Risk : Reward analysis');
    wireCalcCommon(() => {
      const r = riskReward({ pair: chipVal('c-pair'), direction: segVal2('c-dir'), entry: val('c-entry'), sl: val('c-sl'), tp: val('c-tp'), lot: val('c-lot') });
      showCalc(r, () => resRows([
        ['SL distance', `${r.slPips.toFixed(1)} pips`],
        ['TP distance', `${r.tpPips.toFixed(1)} pips`],
        ['R : R ratio', `1 : ${r.rr.toFixed(2)}`, 'hero-row'],
        ['Breakeven win rate', `${r.breakevenWinRate.toFixed(1)}%`],
        ['Max loss', r.maxLoss === null ? '—' : `<span class="neg">-${money(r.maxLoss).slice(0)}</span>`],
        ['Max profit', r.maxProfit === null ? '—' : `<span class="pos">+${money(r.maxProfit)}</span>`],
      ]));
    });
  } else if (calcTab === 'pips') {
    body.innerHTML = calcShell(`
      ${field('Instrument', pairChips('c-pair', 'XAUUSD'))}
      <div class="form-grid" style="margin-top:16px">
        ${field('Price 1', inp('c-p1', '', 'type="number" step="any" inputmode="decimal" placeholder="2650.00"'))}
        ${field('Price 2', inp('c-p2', '', 'type="number" step="any" inputmode="decimal" placeholder="2660.00"'))}
        ${field('Lot size (optional)', inp('c-lot', '', 'type="number" step="any" inputmode="decimal"'))}
      </div>`, 'Pips conversion');
    wireCalcCommon(() => {
      const r = pipsCalc({ pair: chipVal('c-pair'), p1: val('c-p1'), p2: val('c-p2'), lot: val('c-lot') });
      showCalc(r, () => resRows([
        ['Price move', r.move.toFixed(r.digits)],
        ['Pips', r.pips.toFixed(1), 'hero-row'],
        ['Points', r.points.toFixed(0)],
        ['$ value', r.dollarValue === null ? '—' : money(r.dollarValue)],
      ]));
    });
  } else {
    body.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
      <form class="card" id="growth-form" novalidate><h3>Compounding projector</h3>
        <div class="form-grid">
          ${field(`Balance (${cur()})`, inp('g-balance', st.startingBalance, 'type="number" step="any" inputmode="decimal"'))}
          ${field('Risk % / trade', inp('g-risk', st.defaultRiskPct, 'type="number" step="any" inputmode="decimal"'))}
          ${field('Avg R:R (reward)', inp('g-rr', '2', 'type="number" step="any" inputmode="decimal"'))}
          ${field('Win rate %', inp('g-win', '45', 'type="number" step="any" inputmode="decimal"'))}
          ${field('Trades', inp('g-trades', '100', 'type="number" step="1"'))}
        </div>
        <div class="calc-error" id="g-err"></div>
        <button class="btn btn-gradient" type="submit">Project</button>
        <div id="g-result" style="margin-top:16px"></div>
      </form>
      <form class="card" id="dd-form" novalidate><h3>Drawdown recovery</h3>
        <div class="form-grid">
          ${field('Drawdown %', inp('d-dd', '20', 'type="number" step="any" inputmode="decimal"'))}
          ${field(`Balance before (${cur()})`, inp('d-balance', st.startingBalance, 'type="number" step="any" inputmode="decimal"'))}
        </div>
        <div class="calc-error" id="d-err"></div>
        <button class="btn btn-gradient" type="submit">Calculate</button>
        <div id="d-result" style="margin-top:16px"></div>
        <p class="muted" style="font-size:13px;margin-top:12px">Rule of thumb: a 50% loss needs a 100% gain just to get back. Protect the downside first.</p>
      </form>
    </div>`;
    const growth = () => {
      const r = compound({ balance: val('g-balance') || 0, riskPct: val('g-risk') || 0, rr: val('g-rr') || 0, winRatePct: val('g-win') || 0, trades: Math.max(1, Math.floor(val('g-trades') || 1)) });
      $('#g-result').innerHTML = resRows([
        ['Expectancy', `${r.evR >= 0 ? '+' : ''}${r.evR.toFixed(2)}R / trade`],
        ['Projected balance', money(r.finalBalance), 'hero-row'],
        ['Growth', `<span class="${r.growthPct >= 0 ? 'pos' : 'neg'}">${r.growthPct >= 0 ? '+' : ''}${r.growthPct.toFixed(1)}%</span>`],
        ['Breakeven win rate', `${(breakevenWinRate(val('g-rr') || 0) ?? 0).toFixed(1)}%`],
      ]) + `<p class="muted" style="font-size:12.5px;margin-top:8px">Expected-value path — real results vary trade to trade.</p>`;
    };
    const dd = () => {
      const pct = val('d-dd'), bal = val('d-balance');
      const need = drawdownRecovery(pct || 0);
      $('#d-err').textContent = need === null ? 'Drawdown must be between 0 and 100%' : '';
      if (need === null) { $('#d-result').innerHTML = ''; return; }
      const after = bal ? bal * (1 - pct / 100) : null;
      $('#d-result').innerHTML = resRows([
        ['Balance after drawdown', after === null ? '—' : money(after)],
        ['Gain needed to recover', `+${need.toFixed(1)}%`, 'hero-row'],
        ['Amount to make back', bal ? money(bal - after) : '—'],
      ]);
    };
    $('#growth-form').onsubmit = (e) => { e.preventDefault(); growth(); };
    $('#dd-form').onsubmit = (e) => { e.preventDefault(); dd(); };
    $('#growth-form').addEventListener('input', growth);
    $('#dd-form').addEventListener('input', dd);
    growth(); dd();
  }
}

function showCalc(r, render) {
  const err = $('#calc-err');
  if (r.error) { err.textContent = r.error; return; }
  err.textContent = '';
  $('#calc-result').innerHTML = render();
}

function calcLot() {
  const pair = chipVal('c-pair');
  const r = lotSize({
    pair, direction: segVal2('c-dir'), balance: val('c-balance'), riskPct: val('c-risk'),
    entry: val('c-entry'), sl: val('c-sl'), tp: val('c-tp'),
  });
  showCalc(r, () => {
    const m = marginEstimate({ pair, lot: r.lot, price: val('c-entry'), leverage: val('c-lev') });
    return resRows([
      ['Risk amount', money(r.riskAmt)],
      ['SL distance', `${r.slPips.toFixed(1)} pips`],
      ['Lot size (exact)', fmtLot(r.lot)],
      ['Trade this lot (0.01 step)', r.lotRounded >= 0.01 ? fmtLot(r.lotRounded) : '<span class="neg">below 0.01 minimum</span>', 'hero-row'],
      ['Actual risk at that lot', `${money(r.actualRisk)} <span class="muted">(${r.actualRiskPct.toFixed(2)}% of balance)</span>`],
      ['$ per pip', money(r.perPip)],
      ['TP distance', r.tpPips === null ? '—' : `${r.tpPips.toFixed(1)} pips`],
      ['R : R', r.rr === null ? '—' : `1 : ${r.rr.toFixed(2)}`],
      ['TP profit', r.tpProfit === null ? '—' : `<span class="pos">+${money(r.tpProfit)}</span>`],
      ['Max loss', `<span class="neg">-${money(r.maxLoss)}</span>`],
      ['Margin estimate', m ? `≈ ${money(m.margin)} <span class="muted">(notional ${money(m.notional)})</span>` : '— enter entry price'],
    ]) + `<button class="btn btn-small" id="send-to-journal" style="margin-top:14px">Log this setup in journal →</button>`;
  });
  const btn = $('#send-to-journal');
  if (btn) btn.onclick = () => {
    view = 'journal'; render();
    const t = blankTrade();
    Object.assign(t, {
      symbol: pair, direction: segVal2('c-dir') === 'BUY' ? 'LONG' : 'SHORT',
      lot: r.lotRounded >= 0.01 ? r.lotRounded : Math.round(r.lot * 100) / 100, entry: val('c-entry'), sl: val('c-sl'), tp: val('c-tp'), status: 'OPEN',
    });
    openTradeForm(t);
  };
}

/* ---------------- Analytics ---------------- */
function periodCards(trades) {
  const { week, month } = periodSummary(trades);
  const card = (title, p) => `<div class="card period-card">
    <h3>${title} <span class="muted">${p.start} → ${p.end}</span></h3>
    <div class="period-pnl ${p.pnl >= 0 ? 'pos' : 'neg'}">${signed(p.pnl)}</div>
    <div class="period-meta">
      <span><b>${p.trades}</b> trades</span>
      <span><b>${p.trades ? p.winRate.toFixed(0) + '%' : '—'}</b> win rate</span>
      <span>Best day <b class="${p.bestDay && p.bestDay.pnl >= 0 ? 'pos' : 'neg'}">${p.bestDay ? `${signed(p.bestDay.pnl)} · ${p.bestDay.date.slice(5)}` : '—'}</b></span>
    </div></div>`;
  return `<div class="period-grid" style="margin-top:16px">
    ${card('This week', week)}${card('This month', month)}</div>`;
}

function analyticsDepth(trades) {
  const rd = rDistribution(trades);
  const weekday = pnlByWeekday(trades);
  const hours = pnlByHour(trades).filter((h) => h.trades > 0);
  const playbook = playbookStats(trades);
  const tags = tagStats(trades);
  const pf = (v) => (v === Infinity ? '∞' : v.toFixed(2));
  return `
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:18px">
    <div class="card"><h3>R-multiple distribution <span class="muted">PnL ÷ planned risk</span></h3>
      ${rd.counted ? orderedBars(rd.buckets.map((b) => ({
        label: b.label, value: b.count,
        display: `${b.count} · ${((b.count / rd.counted) * 100).toFixed(0)}%`,
      }))) : '<p class="muted">No trades with computable planned risk yet — log entry, stop loss and lot on a known instrument.</p>'}
      <p class="table-note">Avg <b class="${rd.avgR >= 0 ? 'pos' : 'neg'}">${rd.avgR === null ? '—' : (rd.avgR >= 0 ? '+' : '') + rd.avgR.toFixed(2) + 'R'}</b> over ${rd.counted} trade(s)${rd.skipped ? ` · ${rd.skipped} skipped (no SL, lot or known instrument)` : ''}.</p>
    </div>
    <div class="card"><h3>PnL by day of week</h3>
      ${orderedBars(weekday.map((d) => ({ label: d.label, value: d.pnl, display: signed(d.pnl) })))}
      <p class="table-note">${weekday.map((d) => `${d.label} ${d.trades}`).join(' · ')} trades</p>
    </div>
    <div class="card"><h3>PnL by hour <span class="muted">open time</span></h3>
      ${hours.length ? orderedBars(hours.map((h) => ({ label: h.label, value: h.pnl, display: signed(h.pnl) })))
        : '<p class="muted">No timed trades yet.</p>'}
      <p class="table-note">${hours.map((h) => `${h.label} ${h.trades}`).join(' · ')}${hours.length ? ' trades' : ''}</p>
    </div>
  </div>
  <div class="section-head"><h2>Playbook</h2><span class="muted">which setups actually pay</span></div>
  <div class="card table-card"><div class="table-wrap"><table><thead><tr>
    <th>Setup</th><th class="num">Trades</th><th class="num">Win %</th><th class="num">Net PnL</th><th class="num">Profit factor</th>
    <th class="num">Expectancy</th><th class="num">Avg R</th></tr></thead><tbody>
    ${playbook.map((p) => `<tr>
      <td><b>${esc(p.setup)}</b>${p.trades < 10 ? ' <span class="small-flag">small sample</span>' : ''}</td>
      <td>${p.trades}</td><td>${p.winRate.toFixed(0)}%</td>
      <td><span class="pnl-pill ${p.netPnl > 0 ? 'win' : p.netPnl < 0 ? 'loss' : 'flat'}">${signed(p.netPnl)}</span></td>
      <td>${pf(p.profitFactor)}</td>
      <td class="${p.expectancy >= 0 ? 'pos' : 'neg'}">${signed(p.expectancy)}</td>
      <td>${p.avgR === null ? '—' : `<span class="${p.avgR >= 0 ? 'pos' : 'neg'}">${p.avgR >= 0 ? '+' : ''}${p.avgR.toFixed(2)}R</span>`}</td>
    </tr>`).join('')}
  </tbody></table></div>
  <p class="table-note">Setups under 10 trades are unproven — one lucky winner can fake an edge. Judge a setup after 20–30 trades.</p></div>
  <div class="section-head"><h2>Tags</h2><span class="muted">worst first — what your tags cost you</span></div>
  <div class="card table-card">${tags.length ? `<div class="table-wrap"><table><thead><tr>
    <th>Tag</th><th class="num">Trades</th><th class="num">Win %</th><th class="num">Net PnL</th></tr></thead><tbody>
    ${tags.map((t) => `<tr><td><b>${esc(t.tag)}</b></td><td>${t.trades}</td>
      <td>${t.winRate.toFixed(0)}%</td>
      <td><span class="pnl-pill ${t.pnl > 0 ? 'win' : t.pnl < 0 ? 'loss' : 'flat'}">${signed(t.pnl)}</span></td></tr>`).join('')}
  </tbody></table></div>`
    : '<p class="muted" style="padding:14px 4px">No tags yet — tag trades (news, fomo, a+ setup) and this table shows what each habit costs or earns.</p>'}</div>`;
}

function viewAnalytics() {
  const trades = S().trades;
  const s = computeStats(trades);
  if (!s.count) return emptyState('No closed trades yet', 'Analytics unlock after your first closed trade — win rate, profit factor, equity curve and breakdowns.',
    '<button class="btn btn-gradient" data-go="journal" data-new="1">Log a trade</button> <button class="btn" id="load-sample">Load sample data</button>');
  return `
  <div class="grid kpis">
    ${kpi('Total PnL', signed(s.totalPnl), `${s.count} closed`, s.totalPnl >= 0 ? 'pos' : 'neg', { delta: S().settings.startingBalance > 0 ? (s.totalPnl / S().settings.startingBalance) * 100 : null, spark: [0, ...s.curve.map((p) => p.equity)] })}
    ${kpi('Win rate', s.winRate.toFixed(1) + '%', `${s.wins}W · ${s.losses}L`)}
    ${kpi('Avg win', signed(s.avgWin), '', 'pos')}
    ${kpi('Avg loss', signed(s.avgLoss), '', 'neg')}
    ${kpi('Best trade', signed(s.best), '', 'pos')}
    ${kpi('Worst trade', signed(s.worst), '', 'neg')}
    ${kpi('Profit factor', s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2), 'gross win ÷ gross loss')}
    ${kpi('Expectancy', signed(s.expectancy), 'per trade')}
    ${disciplineKpi(trades)}
  </div>
  ${(() => { const pr = performanceRatios(trades); const hold = pr.avgHoldMinutes === null ? '—'
      : pr.avgHoldMinutes >= 1440 ? (pr.avgHoldMinutes / 1440).toFixed(1) + 'd'
      : pr.avgHoldMinutes >= 60 ? (pr.avgHoldMinutes / 60).toFixed(1) + 'h'
      : Math.round(pr.avgHoldMinutes) + 'm';
    return `<div class="grid kpis" style="margin-top:16px">
    ${kpi('Payoff ratio', pr.payoffRatio === null ? '—' : pr.payoffRatio.toFixed(2), 'avg win ÷ avg loss')}
    ${kpi('Recovery factor', pr.recoveryFactor === null ? '—' : pr.recoveryFactor.toFixed(2), 'net PnL ÷ max drawdown', pr.recoveryFactor >= 1 ? 'pos' : 'neg')}
    ${kpi('Longest underwater', pr.longestUnderwater ? pr.longestUnderwater + ' trades' : '—', 'below equity peak')}
    ${kpi('Avg hold time', hold, pr.holdSample ? pr.holdSample + ' timed trades' : 'needs open + close times')}
  </div>`; })()}
  ${periodCards(trades)}
  ${insightsGrid(trades)}
  <div class="card" style="margin-top:16px"><h3>Equity curve</h3><canvas class="chart" id="an-curve"></canvas></div>
  <div style="margin-top:16px">${calendarHeatmap(trades)}</div>
  <div class="two-col" style="margin-top:18px">
    <div class="card"><h3>Daily PnL <span class="muted">last 14 trading days</span></h3><canvas class="chart" id="an-daily"></canvas></div>
    <div class="card"><h3>Win / loss</h3><canvas class="donut" id="an-donut"></canvas>
      <p class="muted" style="text-align:center;font-size:13px">Streaks: best ${s.bestWinStreak} wins · worst ${s.bestLossStreak} losses · max drawdown ${money(s.maxDrawdown)}</p></div>
  </div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:18px">
    <div class="card"><h3>PnL by market</h3>${breakdownRows(groupPnl(trades, (t) => t.market))}</div>
    <div class="card"><h3>PnL by symbol</h3>${breakdownRows(groupPnl(trades, (t) => t.symbol))}</div>
    <div class="card"><h3>PnL by emotion</h3>${breakdownRows(groupPnl(trades, (t) => t.emotion))}</div>
    <div class="card"><h3>PnL by setup</h3>${breakdownRows(groupPnl(trades, (t) => t.setup || 'No setup'))}</div>
  </div>
  ${analyticsDepth(trades)}
  <div class="section-head"><h2>All closed trades</h2></div>
  <div class="card table-card">${tradesTable([...trades].filter((t) => t.status !== 'OPEN')
    .sort((a, b) => String(b.openTime || b.createdAt).localeCompare(String(a.openTime || a.createdAt))))}</div>
  ${screenshotGallery(trades)}`;
}

/* ---------------- Daily review ---------------- */
function viewReview() {
  const key = todayKey();
  const todays = S().trades.filter((t) => (t.openTime || t.createdAt || '').slice(0, 10) === key);
  const pnl = todays.filter((t) => num(t.pnl) !== null).reduce((a, t) => a + num(t.pnl), 0);
  const review = S().reviews[key] || { reflection: '', goals: '' };
  const past = Object.entries(S().reviews).filter(([d]) => d !== key).sort().reverse().slice(0, 7);
  return `
  <div class="grid kpis">
    ${kpi("Today's PnL", signed(pnl), `${todays.length} trade(s) today`, pnl >= 0 ? 'pos' : 'neg')}
    ${kpi('Session time today', fmtDur(sessionSecondsToday()), swRunning ? 'timer running' : swStarted ? 'timer paused — resume from the top bar' : 'start it from the top bar')}
    ${kpi('Trades today', String(todays.length), `${todays.filter((t) => t.status === 'OPEN').length} still open`)}
  </div>
  <div class="two-col" style="margin-top:18px">
    <form class="card" id="review-form">
      <h3>Today's reflection <span class="muted">${key}</span></h3>
      <div class="form-grid" style="grid-template-columns:1fr">
        ${field('What did the market teach you today?', `<textarea id="r-reflection" placeholder="Execution, psychology, what you did well, what to fix…">${esc(review.reflection)}</textarea>`)}
        ${field('Goals for tomorrow', `<textarea id="r-goals" placeholder="Max trades, max risk, one focus rule…">${esc(review.goals)}</textarea>`)}
      </div>
      <button class="btn btn-gradient" type="submit" style="margin-top:16px">Save review</button>
    </form>
    <div>
      <div class="card"><h3>Today's trades</h3>
        ${todays.length ? tradesTable(todays) : '<p class="muted">No trades logged today yet.</p>'}
      </div>
      ${past.length ? `<div class="card" style="margin-top:18px"><h3>Past reviews</h3>
        ${past.map(([d, r]) => `<div class="note-block"><h4>${d}</h4><p>${esc(r.reflection || '—')}</p>
          ${r.goals ? `<p class="muted">Goals: ${esc(r.goals)}</p>` : ''}</div>`).join('')}
      </div>` : ''}
    </div>
  </div>`;
}

/* ---------------- Settings + data ---------------- */
function viewSettings() {
  const st = S().settings;
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(330px,1fr));align-items:start">
    <form class="card" id="settings-form"><h3>Trading settings</h3>
      <div class="form-grid" style="grid-template-columns:1fr 1fr">
        ${field('Your name', inp('s-name', st.traderName))}
        ${field('Currency symbol', inp('s-currency', st.currency, 'maxlength="3"'))}
        ${field('Starting balance', inp('s-balance', st.startingBalance, 'type="number" step="any" inputmode="decimal"'))}
        ${field('Default risk %', inp('s-risk', st.defaultRiskPct, 'type="number" step="any" inputmode="decimal"'))}
        ${field('Default leverage (1:x)', inp('s-lev', st.leverage, 'type="number" step="any" inputmode="decimal"'))}
      </div>
      <h3 style="margin-top:22px">Risk guardrails <span class="muted">0 = off</span></h3>
      <div class="form-grid" style="grid-template-columns:1fr 1fr">
        ${field(`Daily loss limit (${cur()})`, inp('s-daily-loss', st.dailyLossLimit ?? 0, 'type="number" step="any" inputmode="decimal" min="0"'))}
        ${field('Max trades per day', inp('s-max-trades', st.maxTradesPerDay ?? 0, 'type="number" step="1" min="0"'))}
        ${field('Max risk % per trade (warn)', inp('s-max-risk', st.maxRiskPctPerTrade ?? 0, 'type="number" step="any" inputmode="decimal" min="0"'))}
        ${field(`Monthly goal (${cur()})`, inp('s-monthly-goal', st.monthlyGoal ?? 0, 'type="number" step="any" inputmode="decimal" min="0"'))}
      </div>
      <p class="muted" style="font-size:13px;margin-top:12px">Hit the daily loss limit or trade cap and the dashboard tells you to stop. The monthly goal shows as a progress bar on the dashboard.</p>
      <button class="btn btn-gradient" type="submit" style="margin-top:18px">Save settings</button>
    </form>
    <div class="card"><h3>Your data</h3>
      ${dataHealthCard()}
      <p class="muted" style="font-size:14px;margin-bottom:16px">Everything is stored locally${window.journalBridge ? ' in your app data folder' : ' in this browser'} — no account, no cloud. Back up regularly.</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="btn" id="export-json">Export backup (JSON)</button>
        <button class="btn" id="import-json">Restore backup (JSON)</button>
        <button class="btn" id="export-csv">Export trades (CSV)</button>
        <button class="btn" id="import-csv">Import trades (CSV / MT4 / MT5)</button>
        <button class="btn" id="load-sample">Load sample data</button>
        <button class="btn btn-danger" id="wipe">Delete all data</button>
      </div>
      <p class="muted" style="font-size:13px;margin-top:16px">CSV import accepts a DCT Trade Journal export or an MT4/MT5 statement CSV (Ticket, Open Time, Type, Size, Item/Symbol, Price, S/L, T/P, Close Time, Profit) — balance rows are skipped automatically.</p>
      <p class="muted" style="font-size:13px;margin-top:10px">${S().trades.length} trade(s) · ${Object.keys(S().reviews).length} review(s) stored</p>
    </div>
    <div class="card"><h3>About DCT Trade Journal</h3>
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">
        <img src="assets/icon.png" alt="DCT Trade Journal icon" style="width:56px;height:56px;border-radius:14px" />
        <div><div style="font-weight:800;font-size:18px">DCT Trade Journal <span class="muted" style="font-weight:600;font-size:14px">v${APP_VERSION}</span></div>
        <div class="muted" style="font-size:13px">by DevServices · Dawood Tariq</div></div>
      </div>
      <p class="muted" style="font-size:13px">Plan the trade. Size the position. Log the result. Review the lesson.</p>
    </div>
    <div class="card"><h3>Keyboard shortcuts</h3>
      <div class="detail-rows">
        <div class="row"><span class="k">New trade</span><span><span class="kbd">N</span></span></div>
        <div class="row"><span class="k">Calculator</span><span><span class="kbd">C</span></span></div>
        <div class="row"><span class="k">Dashboard</span><span><span class="kbd">D</span></span></div>
        <div class="row"><span class="k">Save form</span><span><span class="kbd">Ctrl</span>+<span class="kbd">S</span></span></div>
        <div class="row"><span class="k">Close / cancel</span><span><span class="kbd">Esc</span></span></div>
      </div>
      <p class="muted" style="font-size:13px;margin-top:12px">Shortcuts pause while you are typing in a field.</p>
    </div>
  </div>`;
}

function download(name, content, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const CSV_COLS = ['id', 'symbol', 'market', 'direction', 'status', 'openTime', 'closeTime', 'lot', 'entry', 'exit', 'sl', 'tp', 'pnl', 'setup', 'timeframe', 'emotion', 'rating', 'tags', 'explanation', 'doubts', 'mistakes', 'lessons'];
function toCsv(trades) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [CSV_COLS.join(','), ...trades.map((t) => CSV_COLS.map((c) => cell(t[c])).join(','))].join('\n');
}
/* Own export + MT4/MT5 statement CSV (parser lives in calc.js, unit-tested). */
function parseCsv(text) {
  return parseTradesCsv(text).map((parsed) => {
    const t = { ...blankTrade(), ...parsed, screenshot: '' };
    if (!t.id) t.id = uid();
    if (!t.createdAt) t.createdAt = new Date().toISOString();
    // Imported trades were never checklist-reviewed — keep them out of the
    // discipline score instead of counting them as undisciplined.
    delete t.checklist;
    t.ruleViolation = false;
    return t;
  });
}

function sampleTrades() {
  const mk = (daysAgo, symbol, direction, entry, exit, lot, setup, emotion, rating, lessons) => {
    const d = new Date(Date.now() - daysAgo * 86400000);
    const iso = d.toISOString().slice(0, 16);
    const t = { ...blankTrade(), symbol, direction, entry, exit, lot, setup, emotion, rating, lessons,
      market: symbol === 'BTCUSD' ? 'Crypto' : 'Forex', openTime: iso, closeTime: iso,
      sl: direction === 'LONG' ? entry - Math.abs(exit - entry) / 2 : entry + Math.abs(exit - entry) / 2,
      tp: direction === 'LONG' ? entry + Math.abs(exit - entry) * 1.5 : entry - Math.abs(exit - entry) * 1.5,
      tags: `sample, ${emotion.toLowerCase()}`,
      explanation: 'Sample trade — delete anytime from the journal.' };
    const fullCheck = Object.fromEntries(CHECKLIST_ITEMS.map(([k]) => [k, true]));
    t.checklist = emotion === 'FOMO'
      ? { ...fullCheck, playbook: false, calm: false }
      : emotion === 'Bored' ? { ...fullCheck, trigger: false } : fullCheck;
    t.ruleViolation = emotion === 'FOMO';
    const auto = tradeAutoPnl(t);
    t.pnl = auto === null ? Math.round((exit - entry) * lot * 10) : Math.round(auto * 100) / 100;
    return t;
  };
  return [
    mk(6, 'XAUUSD', 'LONG', 2642.5, 2655.0, 0.1, 'Breakout', 'Confident', 4, 'Wait for retest confirmation.'),
    mk(5, 'EURUSD', 'SHORT', 1.089, 1.092, 0.2, 'Range fade', 'FOMO', 2, 'Do not fade strong momentum.'),
    mk(4, 'XAUUSD', 'SHORT', 2661.0, 2648.5, 0.1, 'Liquidity sweep', 'Calm', 5, 'A+ setup — size was right.'),
    mk(3, 'GBPUSD', 'LONG', 1.271, 1.266, 0.15, 'Trend pullback', 'Fearful', 3, 'Moved SL early; trust the plan.'),
    mk(2, 'XAUUSD', 'LONG', 2652.0, 2671.5, 0.1, 'Breakout', 'Disciplined', 5, 'Let winners run to TP.'),
    mk(1, 'EURUSD', 'LONG', 1.084, 1.091, 0.2, 'Trend pullback', 'Calm', 4, 'Clean execution.'),
    mk(0, 'XAUUSD', 'SHORT', 2675.0, 2669.0, 0.05, 'Range fade', 'Bored', 3, 'Half size on B setups.'),
  ];
}

/* ---------------- render + wiring ---------------- */
const TITLES = { dashboard: 'Dashboard', journal: 'Journal', calculator: 'Calculator', analytics: 'Analytics', review: 'Daily Review', settings: 'Settings' };
const SUBTITLES = {
  dashboard: 'Your trading at a glance',
  journal: 'Every trade, its plan and its lesson',
  calculator: 'Size the position before you risk capital',
  analytics: 'The patterns behind your performance',
  review: 'Reflect today, trade better tomorrow',
  settings: 'Preferences, backups and your data',
};
const VIEWS = { dashboard: viewDashboard, journal: viewJournal, calculator: viewCalculator, analytics: viewAnalytics, review: viewReview, settings: viewSettings };

function render() {
  $('#view-title').textContent = TITLES[view];
  const subEl = $('#view-subtitle'); if (subEl) subEl.textContent = SUBTITLES[view] || '';
  $$('#nav button, #tabbar button').forEach((b) => { const on=b.dataset.view===view; b.classList.toggle('active', on); if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  $('#view').innerHTML = VIEWS[view]();
  renderSideStats();
  wireView();
  // charts after layout
  requestAnimationFrame(() => {
    const s = computeStats(S().trades);
    if (view === 'dashboard') {
      lineChart($('#dash-curve'), s.curve, (v) => money(v));
      donut($('#dash-donut'), s.wins, s.losses);
    }
    if (view === 'analytics' && s.count) {
      lineChart($('#an-curve'), s.curve, (v) => money(v));
      barChart($('#an-daily'), dailyPnl(S().trades), (v) => money(v));
      donut($('#an-donut'), s.wins, s.losses);
    }
  });
}

function wireView() {
  const dis = $('#dismiss-onboarding');
  if (dis) dis.onclick = () => { S().meta = { ...(S().meta||{}), onboardingDismissed: true }; saveState(); render(); };
  $$('[data-go]').forEach((b) => b.onclick = () => {
    view = b.dataset.go; render();
    if (b.dataset.new) openTradeForm(null);
  });
  $$('[data-trade]').forEach((r) => {
    const open = () => { selectedId = r.dataset.trade; if (view !== 'journal') view = 'journal'; render(); };
    r.onclick = open;
    r.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  });
  const sample = $('#load-sample');
  if (sample) sample.onclick = () => {
    S().trades.push(...sampleTrades());
    saveState(); render();
    toast('Sample trades loaded — tagged "sample", delete anytime', 'ok');
  };

  if (view === 'journal') {
    const rerender = () => { const v = $('#f-q').value; render(); const q = $('#f-q'); q.focus(); q.setSelectionRange(v.length, v.length); };
    $('#f-q').addEventListener('input', (e) => { filters.q = e.target.value; rerender(); });
    $('#f-market').onchange = (e) => { filters.market = e.target.value; render(); };
    $('#f-result').onchange = (e) => { filters.result = e.target.value; render(); };
    $('#f-month').onchange = (e) => { filters.month = e.target.value; render(); };
    const nt = () => openTradeForm(null);
    if ($('#new-trade')) $('#new-trade').onclick = nt;
    if ($('#new-trade-2')) $('#new-trade-2').onclick = nt;
    if ($('#clear-filters')) $('#clear-filters').onclick = () => { filters = { q: '', market: 'All', result: 'All', month: '' }; render(); };
    if ($('#edit-trade')) $('#edit-trade').onclick = () => openTradeForm(S().trades.find((t) => t.id === selectedId));
    if ($('#delete-trade')) $('#delete-trade').onclick = async () => {
      const t = S().trades.find((x) => x.id === selectedId);
      if (await confirmModal('Delete this trade?', `${t.symbol} ${t.direction} will be removed permanently.`)) {
        S().trades = S().trades.filter((x) => x.id !== selectedId);
        selectedId = null; saveState(); render(); toast('Trade deleted', 'ok');
      }
    };
    if (formDraft) { $('#form-slot').innerHTML = tradeForm(formDraft); wireTradeForm(); }
  }

  if (view === 'calculator') renderCalcBody();

  if (view === 'review') {
    $('#review-form').onsubmit = (e) => {
      e.preventDefault();
      S().reviews[todayKey()] = { reflection: $('#r-reflection').value, goals: $('#r-goals').value };
      saveState(); render(); toast('Review saved — see you tomorrow, trader', 'ok');
    };
  }

  if (view === 'settings') {
    $('#settings-form').onsubmit = (e) => {
      e.preventDefault();
      Object.assign(S().settings, {
        traderName: $('#s-name').value.trim() || 'Dawood',
        currency: $('#s-currency').value.trim() || '$',
        startingBalance: num($('#s-balance').value) ?? 0,
        defaultRiskPct: num($('#s-risk').value) ?? 1,
        leverage: num($('#s-lev').value) ?? 100,
        dailyLossLimit: Math.max(0, num($('#s-daily-loss').value) ?? 0),
        maxTradesPerDay: Math.max(0, Math.floor(num($('#s-max-trades').value) ?? 0)),
        maxRiskPctPerTrade: Math.max(0, num($('#s-max-risk').value) ?? 0),
        monthlyGoal: Math.max(0, num($('#s-monthly-goal').value) ?? 0),
      });
      saveState(); render(); toast('Settings saved', 'ok');
    };
    $('#export-json').onclick = () => { S().meta = { ...(S().meta||{}), lastBackupAt: new Date().toISOString() }; saveState(); download(`dct-trade-journal-backup-${todayKey()}.json`, JSON.stringify(S(), null, 2)); render(); toast('Backup exported', 'ok'); };
    $('#export-csv').onclick = () => { download(`trades-${todayKey()}.csv`, toCsv(S().trades), 'text/csv'); toast('Trades exported as CSV', 'ok'); };
    $('#import-json').onclick = () => pickFile('.json,application/json', async (text) => {
      try {
        const data = JSON.parse(text);
        if (!Array.isArray(data.trades)) throw new Error('bad file');
        if (await confirmModal('Restore backup?', `This replaces current data with ${data.trades.length} trade(s) from the backup.`, 'Restore')) {
          replaceState(data); selectedId = null; render(); toast('Backup restored', 'ok');
        }
      } catch { toast('That file is not a valid journal backup', 'err'); }
    }, true);
    $('#import-csv').onclick = () => pickFile('.csv,text/csv', (text) => {
      try {
        const trades = parseCsv(text);
        if (!trades.length) throw new Error('empty');
        S().trades.push(...trades); saveState(); render();
        toast(`Imported ${trades.length} trade(s)`, 'ok');
      } catch { toast('Could not read that CSV', 'err'); }
    }, true);
    $('#wipe').onclick = async () => {
      if (await confirmModal('Delete ALL data?', 'Every trade, review and setting will be erased. Export a backup first if unsure.', 'Delete everything')) {
        replaceState({ trades: [], reviews: {}, sessions: {}, settings: S().settings });
        selectedId = null; render(); toast('All data deleted', 'ok');
      }
    };
  }
}

/* ---------------- init ---------------- */
async function init() {
  const verEl = $('#app-version'); if (verEl) verEl.textContent = `v${APP_VERSION}`;
  await loadState();
  $$('#nav button, #tabbar button').forEach((b) => b.onclick = () => {
    view = b.dataset.view; render();
    $('#sidebar').classList.remove('open');
  });
  $('#menu-btn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#sw-btn').onclick = toggleStopwatch;
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      const form = $('#trade-form') || $('#review-form') || $('#settings-form');
      if (form) { e.preventDefault(); form.requestSubmit(); }
      return;
    }
    if (typing) return;
    const k = e.key.toLowerCase();
    if (k === 'n') { view = 'journal'; render(); openTradeForm(null); }
    else if (k === 'c') { view = 'calculator'; render(); }
    else if (k === 'd') { view = 'dashboard'; render(); }
    else if (k === 'escape') { $('#modal-root').innerHTML = ''; $('#sidebar').classList.remove('open'); }
  });
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (view === 'dashboard' || view === 'analytics') render(); }, 160);
  });
  window.addEventListener('beforeunload', checkpointSession);
  window.addEventListener('pagehide', checkpointSession);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') checkpointSession();
  });
  setInterval(tickClock, 1000);
  setStopwatchUI(); // manual Start — timer waits for Dawood
  tickClock();
  render();
}
init();
