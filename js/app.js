import {
  INSTRUMENTS, num, lotSize, pnlCalc, riskReward, pipsCalc, compound,
  drawdownRecovery, marginEstimate, breakevenWinRate, expectancyR,
  tradeAutoPnl, tradeRR, computeStats, fmtMoney, fmtSigned, fmtLot,
} from './calc.js';
import { loadState, getState, saveState, replaceState, uid, todayKey } from './store.js';
import { lineChart, barChart, donut } from './charts.js';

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
    $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal">
      <h3>${esc(title)}</h3><p class="muted">${esc(body)}</p>
      <div class="actions"><button class="btn" id="m-cancel">Cancel</button>
      <button class="btn btn-danger" id="m-ok">${esc(confirmLabel)}</button></div></div></div>`;
    const done = (v) => { $('#modal-root').innerHTML = ''; resolve(v); };
    $('#m-cancel').onclick = () => done(false);
    $('#m-ok').onclick = () => done(true);
    $('.modal-back').onclick = (e) => { if (e.target.classList.contains('modal-back')) done(false); };
  });
}

/* ---------------- session stopwatch + clock ---------------- */
let swRunning = false, swStart = 0, swBase = 0;
function sessionSecondsToday() {
  const saved = S().sessions[todayKey()] || 0;
  return saved + (swRunning ? Math.floor((Date.now() - swStart) / 1000) : 0);
}
const fmtDur = (s) => [s / 3600, (s % 3600) / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
function tickClock() {
  const now = new Date();
  $('#live-clock').textContent = now.toLocaleTimeString('en-GB');
  $('#live-date').textContent = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const total = sessionSecondsToday();
  $('#sw-display').textContent = fmtDur(swRunning ? swBase + Math.floor((Date.now() - swStart) / 1000) : swBase);
  $('#sw-today').textContent = `today ${fmtDur(total)}`;
}
function toggleStopwatch() {
  if (!swRunning) { swRunning = true; swStart = Date.now(); $('#sw-btn').textContent = 'Pause'; }
  else {
    swRunning = false;
    const elapsed = Math.floor((Date.now() - swStart) / 1000);
    swBase += elapsed;
    S().sessions[todayKey()] = (S().sessions[todayKey()] || 0) + elapsed;
    saveState();
    $('#sw-btn').textContent = 'Start';
    toast(`Session saved — ${fmtDur(sessionSecondsToday())} focused today`, 'ok');
  }
  tickClock();
}

/* ---------------- shared bits ---------------- */
function kpi(label, value, sub = '', cls = '') {
  return `<div class="kpi"><div class="label">${label}</div><div class="value ${cls}">${value}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
}
function emptyState(title, body, actions = '') {
  return `<div class="card empty"><div class="big">↗</div><h3>${title}</h3><p>${body}</p><div class="actions">${actions}</div></div>`;
}
function breakdownRows(map) {
  const entries = Object.entries(map).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  if (!entries.length) return '<p class="muted">No data yet.</p>';
  const max = Math.max(...entries.map(([, v]) => Math.abs(v)), 1);
  return entries.map(([k, v]) => `<div class="bbar"><span>${esc(k)}</span>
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
function renderSideStats() {
  const s = computeStats(S().trades);
  const today = S().trades.filter((t) => (t.closeTime || t.openTime || '').slice(0, 10) === todayKey() && num(t.pnl) !== null);
  const todayPnl = today.reduce((a, t) => a + num(t.pnl), 0);
  $('#side-stats').innerHTML = `
    <div class="row"><span class="muted">Total PnL</span><b class="${s.totalPnl >= 0 ? 'pos' : 'neg'}">${signed(s.totalPnl)}</b></div>
    <div class="row"><span class="muted">Today</span><b class="${todayPnl >= 0 ? 'pos' : 'neg'}">${signed(todayPnl)}</b></div>
    <div class="row"><span class="muted">Win rate</span><b>${s.count ? s.winRate.toFixed(0) + '%' : '—'}</b></div>
    <div class="row"><span class="muted">Trades</span><b>${s.count}${s.openCount ? ` <span class="amber">(${s.openCount} open)</span>` : ''}</b></div>`;
}

/* ---------------- Dashboard ---------------- */
function viewDashboard() {
  const trades = S().trades;
  const s = computeStats(trades);
  const balance = S().settings.startingBalance + s.totalPnl;
  const recent = [...trades].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);
  const name = S().settings.traderName || 'Trader';
  return `
  <div class="hero">
    <h2>Trade. Journal. <span class="outline">Improve.</span></h2>
    <p>Assalam-o-Alaikum ${esc(name)} — plan the trade, size the position, log the result, review the lesson. Discipline compounds.</p>
    <div class="actions">
      <button class="btn btn-solid" data-go="journal" data-new="1">+ Log a trade</button>
      <button class="btn" data-go="calculator">Position calculator</button>
      <button class="btn" data-go="review">Daily review</button>
    </div>
  </div>
  <div class="grid kpis">
    ${kpi('Account balance', money(balance), `started ${money(S().settings.startingBalance)}`)}
    ${kpi('Total PnL', signed(s.totalPnl), `${s.count} closed trades`, s.totalPnl >= 0 ? 'pos' : 'neg')}
    ${kpi('Win rate', s.count ? s.winRate.toFixed(1) + '%' : '—', `${s.wins}W · ${s.losses}L`)}
    ${kpi('Profit factor', s.count ? (s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2)) : '—', `expectancy ${signed(s.expectancy)}/trade`)}
    ${kpi('Current streak', s.currentStreak ? `${Math.abs(s.currentStreak)} ${s.currentStreak > 0 ? 'wins' : 'losses'}` : '—', `best ${s.bestWinStreak}W · worst ${s.bestLossStreak}L`, s.currentStreak > 0 ? 'pos' : s.currentStreak < 0 ? 'neg' : '')}
    ${kpi('Max drawdown', money(s.maxDrawdown), 'peak-to-trough (closed)')}
  </div>
  <div class="two-col" style="margin-top:18px">
    <div class="card"><h3>Equity curve <span class="muted">cumulative PnL</span></h3><canvas class="chart" id="dash-curve"></canvas></div>
    <div class="card"><h3>Win / loss</h3><canvas class="donut" id="dash-donut"></canvas>
      <p class="muted" style="text-align:center;font-size:13px">Avg win <b class="pos">${signed(s.avgWin)}</b> · Avg loss <b class="neg">${signed(s.avgLoss)}</b></p></div>
  </div>
  <div class="section-head"><h2>Recent trades</h2><div class="spacer"></div>
    <button class="btn btn-small" data-go="journal">View journal</button></div>
  ${recent.length ? `<div class="card" style="padding:6px 14px">${tradesTable(recent)}</div>`
    : emptyState('No trades logged yet', 'Log your first trade, or explore with sample data you can delete anytime.',
      `<button class="btn btn-gradient" data-go="journal" data-new="1">Log first trade</button>
       <button class="btn" id="load-sample">Load sample data</button>`)}`;
}

function tradesTable(trades) {
  return `<div style="overflow-x:auto"><table><thead><tr>
    <th>Date</th><th>Symbol</th><th>Dir</th><th class="hide-m">Market</th><th>Lot</th>
    <th class="hide-m">Entry → Exit</th><th>R:R</th><th>PnL</th><th>Status</th></tr></thead><tbody>
    ${trades.map((t) => {
      const rr = tradeRR(t);
      return `<tr class="clickable" data-trade="${t.id}">
      <td>${esc((t.openTime || t.createdAt || '').slice(0, 10))}</td>
      <td><b>${esc(t.symbol)}</b></td>
      <td><span class="badge ${t.direction === 'SHORT' ? 'short' : 'long'}">${esc(t.direction)}</span></td>
      <td class="hide-m">${esc(t.market)}</td><td>${esc(t.lot ?? '—')}</td>
      <td class="hide-m mono">${esc(t.entry ?? '—')} → ${esc(t.exit ?? '—')}</td>
      <td>${rr ? '1:' + rr.toFixed(2) : '—'}</td>
      <td class="${num(t.pnl) >= 0 ? 'pos' : 'neg'}"><b>${t.pnl === '' || t.pnl == null ? '—' : signed(num(t.pnl))}</b></td>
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
      ${list.length ? `<div class="card" style="padding:6px 14px">${tradesTable(list)}</div>
        <p class="muted" style="margin-top:10px;font-size:13px">${list.length} trade(s) · click a row for detail</p>`
      : emptyState(S().trades.length ? 'No trades match your filters' : 'Your journal is empty',
          S().trades.length ? 'Try widening the search or clearing filters.' : 'Log your first trade — future you will thank present you.',
          S().trades.length ? '<button class="btn" id="clear-filters">Clear filters</button>'
            : '<button class="btn btn-gradient" id="new-trade-2">Log first trade</button> <button class="btn" id="load-sample">Load sample data</button>')}
      <div id="form-slot" style="margin-top:18px"></div>
    </div>
    <div id="detail-slot">${sel ? tradeDetail(sel) : `<div class="card empty"><div class="big">▤</div><h3>No trade selected</h3><p>Select a trade to see its full story — plan, psychology and lessons.</p></div>`}</div>
  </div>`;
}

function tradeDetail(t) {
  const rr = tradeRR(t);
  const row = (k, v) => `<div class="row"><span class="k">${k}</span><span>${v}</span></div>`;
  const note = (title, v) => v ? `<div class="note-block"><h4>${title}</h4><p>${esc(v)}</p></div>` : '';
  return `<div class="card">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <h3 style="margin:0;font-size:19px">${esc(t.symbol)}</h3>
      <span class="badge ${t.direction === 'SHORT' ? 'short' : 'long'}">${esc(t.direction)}</span>
      <span class="badge ${t.status === 'OPEN' ? 'open' : 'closed'}">${esc(t.status)}</span>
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
      ${row('Emotion', esc(t.emotion || '—'))}
      ${row('Execution rating', t.rating ? '★'.repeat(t.rating) + '☆'.repeat(5 - t.rating) : '—')}
      ${row('Tags', esc(t.tags || '—'))}
    </div>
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
      ${field('Symbol', inp('t-symbol', t.symbol, 'placeholder="XAUUSD" autocomplete="off"'), 'e-symbol')}
      ${field('Market', `<select id="t-market">${MARKETS.map((m) => `<option ${t.market === m ? 'selected' : ''}>${m}</option>`).join('')}</select>`)}
      ${field('Direction', seg('t-direction', ['LONG', 'SHORT'], t.direction, (o) => o.toLowerCase()))}
      ${field('Status', seg('t-status', ['OPEN', 'CLOSED'], t.status))}
      ${field('Open time', inp('t-open', t.openTime, 'type="datetime-local"'))}
      ${field('Close time', inp('t-close', t.closeTime, 'type="datetime-local"'))}
      ${field('Lot size', inp('t-lot', t.lot, 'type="number" step="0.01" min="0" placeholder="0.10"'), 'e-lot')}
      ${field('Entry price', inp('t-entry', t.entry, 'type="number" step="any" placeholder="2650.00"'))}
      ${field('Exit price', inp('t-exit', t.exit, 'type="number" step="any" placeholder="2660.00"'))}
      ${field('Stop loss', inp('t-sl', t.sl, 'type="number" step="any"'))}
      ${field('Take profit', inp('t-tp', t.tp, 'type="number" step="any"'))}
      ${field(`PnL (${cur()}) — blank = auto`, inp('t-pnl', t.pnl, 'type="number" step="any" placeholder="auto"'))}
      ${field('Setup / strategy', inp('t-setup', t.setup, 'placeholder="Breakout, OB, FVG…"'))}
      ${field('Timeframe', `<select id="t-tf">${TIMEFRAMES.map((x) => `<option ${t.timeframe === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
      ${field('Emotion', `<select id="t-emotion">${EMOTIONS.map((x) => `<option ${t.emotion === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
      ${field('Execution rating', `<div class="stars" id="t-stars">${[1, 2, 3, 4, 5].map((n) =>
        `<button type="button" data-n="${n}" class="${t.rating >= n ? 'on' : ''}">★</button>`).join('')}</div>`)}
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
    <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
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
    $('#t-live').innerHTML =
      `Auto PnL: <b class="${auto >= 0 ? 'pos' : 'neg'}">${auto === null ? '— (unknown instrument or missing prices)' : signed(auto)}</b>` +
      ` &nbsp;·&nbsp; Planned R:R: <b>${rr ? '1 : ' + rr.toFixed(2) : '—'}</b>` +
      (rr ? ` &nbsp;·&nbsp; Breakeven win rate: <b>${breakevenWinRate(rr).toFixed(1)}%</b>` : '');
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
    const setErr = (id, msg) => { const el = $(id); if (el) el.textContent = msg; if (msg) ok = false; };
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
        ${field(`Balance (${cur()})`, inp('c-balance', st.startingBalance, 'type="number" step="any"'))}
        <div class="field"><label>Risk %</label>${inp('c-risk', st.defaultRiskPct, 'type="number" step="any"')}
          <div class="preset-row">${[0.25, 0.5, 1, 2, 3].map((r) => `<button type="button" class="chip" data-risk="${r}">${r}%</button>`).join('')}</div></div>
        ${field('Entry price (optional)', inp('c-entry', '', 'type="number" step="any" placeholder="2650.00"'))}
        ${field('Stop loss — price or pips', inp('c-sl', '', 'type="number" step="any" placeholder="2645 or 50"'))}
        ${field('Take profit — price or pips', inp('c-tp', '', 'type="number" step="any" placeholder="2660 or 100"'))}
        ${field('Leverage (margin est.)', inp('c-lev', st.leverage, 'type="number" step="any"'))}
      </div>`, 'Position size');
    $$('[data-risk]').forEach((b) => b.onclick = () => { $('#c-risk').value = b.dataset.risk; calcLot(true); });
    wireCalcCommon(calcLot);
  } else if (calcTab === 'pnl') {
    body.innerHTML = calcShell(`
      ${field('Instrument', pairChips('c-pair', 'XAUUSD'))}
      <div class="form-grid" style="margin-top:16px">
        ${field('Direction', dirSeg('c-dir'))}
        ${field('Lot size', inp('c-lot', '0.10', 'type="number" step="any"'))}
        ${field('Entry price', inp('c-entry', '', 'type="number" step="any"'))}
        ${field('Exit price', inp('c-exit', '', 'type="number" step="any"'))}
        ${field('…or signed pips', inp('c-pips', '', 'type="number" step="any" placeholder="+50 / -30"'))}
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
        ${field('Entry price (optional)', inp('c-entry', '', 'type="number" step="any"'))}
        ${field('Stop loss — price or pips', inp('c-sl', '', 'type="number" step="any"'))}
        ${field('Take profit — price or pips', inp('c-tp', '', 'type="number" step="any"'))}
        ${field('Lot size (optional)', inp('c-lot', '', 'type="number" step="any"'))}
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
        ${field('Price 1', inp('c-p1', '', 'type="number" step="any" placeholder="2650.00"'))}
        ${field('Price 2', inp('c-p2', '', 'type="number" step="any" placeholder="2660.00"'))}
        ${field('Lot size (optional)', inp('c-lot', '', 'type="number" step="any"'))}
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
          ${field(`Balance (${cur()})`, inp('g-balance', st.startingBalance, 'type="number" step="any"'))}
          ${field('Risk % / trade', inp('g-risk', st.defaultRiskPct, 'type="number" step="any"'))}
          ${field('Avg R:R (reward)', inp('g-rr', '2', 'type="number" step="any"'))}
          ${field('Win rate %', inp('g-win', '45', 'type="number" step="any"'))}
          ${field('Trades', inp('g-trades', '100', 'type="number" step="1"'))}
        </div>
        <div class="calc-error" id="g-err"></div>
        <button class="btn btn-gradient" type="submit">Project</button>
        <div id="g-result" style="margin-top:16px"></div>
      </form>
      <form class="card" id="dd-form" novalidate><h3>Drawdown recovery</h3>
        <div class="form-grid">
          ${field('Drawdown %', inp('d-dd', '20', 'type="number" step="any"'))}
          ${field(`Balance before (${cur()})`, inp('d-balance', st.startingBalance, 'type="number" step="any"'))}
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
      ['Lot size', fmtLot(r.lot), 'hero-row'],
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
      lot: Math.round(r.lot * 100) / 100, entry: val('c-entry'), sl: val('c-sl'), tp: val('c-tp'), status: 'OPEN',
    });
    openTradeForm(t);
  };
}

/* ---------------- Analytics ---------------- */
function viewAnalytics() {
  const trades = S().trades;
  const s = computeStats(trades);
  if (!s.count) return emptyState('No closed trades yet', 'Analytics unlock after your first closed trade — win rate, profit factor, equity curve and breakdowns.',
    '<button class="btn btn-gradient" data-go="journal" data-new="1">Log a trade</button> <button class="btn" id="load-sample">Load sample data</button>');
  return `
  <div class="grid kpis">
    ${kpi('Total PnL', signed(s.totalPnl), `${s.count} closed`, s.totalPnl >= 0 ? 'pos' : 'neg')}
    ${kpi('Win rate', s.winRate.toFixed(1) + '%', `${s.wins}W · ${s.losses}L`)}
    ${kpi('Avg win', signed(s.avgWin), '', 'pos')}
    ${kpi('Avg loss', signed(s.avgLoss), '', 'neg')}
    ${kpi('Best trade', signed(s.best), '', 'pos')}
    ${kpi('Worst trade', signed(s.worst), '', 'neg')}
    ${kpi('Profit factor', s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2), 'gross win ÷ gross loss')}
    ${kpi('Expectancy', signed(s.expectancy), 'per trade')}
  </div>
  <div class="card" style="margin-top:18px"><h3>Equity curve</h3><canvas class="chart" id="an-curve"></canvas></div>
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
  <div class="section-head"><h2>All closed trades</h2></div>
  <div class="card" style="padding:6px 14px">${tradesTable([...trades].filter((t) => t.status !== 'OPEN')
    .sort((a, b) => String(b.openTime || b.createdAt).localeCompare(String(a.openTime || a.createdAt))))}</div>`;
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
    ${kpi('Session time today', fmtDur(sessionSecondsToday()), swRunning ? 'stopwatch running' : 'start it from the top bar')}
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
        ${field('Starting balance', inp('s-balance', st.startingBalance, 'type="number" step="any"'))}
        ${field('Default risk %', inp('s-risk', st.defaultRiskPct, 'type="number" step="any"'))}
        ${field('Default leverage (1:x)', inp('s-lev', st.leverage, 'type="number" step="any"'))}
      </div>
      <button class="btn btn-gradient" type="submit" style="margin-top:18px">Save settings</button>
    </form>
    <div class="card"><h3>Your data</h3>
      <p class="muted" style="font-size:14px;margin-bottom:16px">Everything is stored locally${window.journalBridge ? ' in your app data folder' : ' in this browser'} — no account, no cloud. Back up regularly.</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="btn" id="export-json">⬇ Export backup (JSON)</button>
        <button class="btn" id="import-json">⬆ Restore backup (JSON)</button>
        <button class="btn" id="export-csv">⬇ Export trades (CSV)</button>
        <button class="btn" id="import-csv">⬆ Import trades (CSV)</button>
        <button class="btn" id="load-sample">Load sample data</button>
        <button class="btn btn-danger" id="wipe">Delete all data</button>
      </div>
      <p class="muted" style="font-size:13px;margin-top:16px">${S().trades.length} trade(s) · ${Object.keys(S().reviews).length} review(s) stored</p>
    </div>
    <div class="card"><h3>About TradePulse</h3>
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">
        <img src="assets/icon.png" alt="TradePulse icon" style="width:56px;height:56px;border-radius:14px" />
        <div><div style="font-weight:800;font-size:18px">TradePulse <span class="muted" style="font-weight:600;font-size:14px">v1.0.1</span></div>
        <div class="muted" style="font-size:13px">Trading Journal by DevServices · Dawood Tariq</div></div>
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
function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => {
    const t = { ...blankTrade(), screenshot: '' };
    head.forEach((h, i) => { if (CSV_COLS.includes(h.trim())) t[h.trim()] = r[i] ?? ''; });
    for (const k of ['lot', 'entry', 'exit', 'sl', 'tp', 'pnl', 'rating']) t[k] = num(t[k]);
    t.symbol = (t.symbol || 'XAUUSD').toUpperCase();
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
      tags: 'sample', explanation: 'Sample trade — delete anytime from the journal.' };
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
const VIEWS = { dashboard: viewDashboard, journal: viewJournal, calculator: viewCalculator, analytics: viewAnalytics, review: viewReview, settings: viewSettings };

function render() {
  $('#view-title').textContent = TITLES[view];
  $$('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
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
  $$('[data-go]').forEach((b) => b.onclick = () => {
    view = b.dataset.go; render();
    if (b.dataset.new) openTradeForm(null);
  });
  $$('[data-trade]').forEach((r) => r.onclick = () => {
    selectedId = r.dataset.trade;
    if (view !== 'journal') { view = 'journal'; }
    render();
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
      });
      saveState(); render(); toast('Settings saved', 'ok');
    };
    $('#export-json').onclick = () => { download(`tradepulse-backup-${todayKey()}.json`, JSON.stringify(S(), null, 2)); toast('Backup exported', 'ok'); };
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
  await loadState();
  $$('#nav button').forEach((b) => b.onclick = () => {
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
  window.addEventListener('resize', () => { if (view === 'dashboard' || view === 'analytics') render(); });
  setInterval(tickClock, 1000);
  tickClock();
  render();
}
init();
