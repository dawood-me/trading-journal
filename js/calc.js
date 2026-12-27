// Pure calculation engine — formulas ported from Dawood's trading_calculator.py v5.0
// pip_value = $ per pip per 1.00 lot. Works in browser (ES module) and Node tests.

export const INSTRUMENTS = {
  XAUUSD: { pipValue: 10.0, pipSize: 0.1, digits: 2, label: 'Gold / US Dollar' },
  EURUSD: { pipValue: 10.0, pipSize: 0.0001, digits: 5, label: 'Euro / US Dollar' },
  GBPUSD: { pipValue: 10.0, pipSize: 0.0001, digits: 5, label: 'Pound / US Dollar' },
  XAGUSD: { pipValue: 50.0, pipSize: 0.01, digits: 3, label: 'Silver / US Dollar' },
  USOIL: { pipValue: 10.0, pipSize: 0.01, digits: 2, label: 'WTI Crude Oil' },
  DXY: { pipValue: 1.0, pipSize: 0.001, digits: 3, label: 'US Dollar Index' },
};

export const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

const inst = (pair) => INSTRUMENTS[pair] || INSTRUMENTS.XAUUSD;

/** Distance in pips between two prices (absolute). */
export function pipsBetween(pair, p1, p2) {
  return Math.abs(p1 - p2) / inst(pair).pipSize;
}

/**
 * Resolve a stop/target input that may be a price or a pip distance.
 * Mirrors the prototype: if entry is given, value is treated as a price
 * and must sit on the correct side; otherwise it is a pip distance.
 * Returns { pips } or { error }.
 */
export function resolveDistance(pair, direction, entry, value, kind /* 'SL' | 'TP' */) {
  if (value === null || value === undefined) return { error: `Enter ${kind === 'SL' ? 'Stop Loss' : 'Take Profit'}` };
  if (entry !== null && entry !== undefined) {
    const buy = direction === 'BUY' || direction === 'LONG';
    const diff = kind === 'SL'
      ? (buy ? entry - value : value - entry)
      : (buy ? value - entry : entry - value);
    if (diff <= 0) {
      const side = kind === 'SL' ? (buy ? 'below' : 'above') : (buy ? 'above' : 'below');
      return { error: `${kind} must be ${side} entry` };
    }
    return { pips: diff / inst(pair).pipSize };
  }
  if (value <= 0) return { error: `${kind} must be > 0` };
  return { pips: value };
}

/** Lot size tab. */
export function lotSize({ pair, direction = 'BUY', balance, riskPct, entry = null, sl = null, tp = null }) {
  const { pipValue } = inst(pair);
  if (!balance || balance <= 0) return { error: 'Enter a valid balance' };
  if (!riskPct || riskPct <= 0) return { error: 'Enter risk %' };
  const riskAmt = (balance * riskPct) / 100;
  const slR = resolveDistance(pair, direction, entry, sl, 'SL');
  if (slR.error) return slR;
  const lot = riskAmt / (slR.pips * pipValue);
  let tpPips = null, tpProfit = null, rr = null;
  if (tp !== null && tp !== undefined) {
    const tpR = resolveDistance(pair, direction, entry, tp, 'TP');
    if (!tpR.error) {
      tpPips = tpR.pips;
      tpProfit = lot * tpPips * pipValue;
      rr = tpPips / slR.pips;
    }
  }
  // Brokers trade in 0.01 steps: round DOWN so actual risk never
  // exceeds the planned risk, and report what will really be risked.
  const lotRounded = Math.floor(lot * 100) / 100;
  const actualRisk = lotRounded * slR.pips * pipValue;
  return {
    riskAmt, slPips: slR.pips, lot, lotRounded, actualRisk,
    actualRiskPct: balance > 0 ? (actualRisk / balance) * 100 : null,
    perPip: lot * pipValue,
    tpPips, tpProfit, rr, maxLoss: riskAmt,
    breakevenWinRate: rr ? breakevenWinRate(rr) : null,
  };
}

/** P&L tab: from entry/exit prices or signed pips. */
export function pnlCalc({ pair, direction = 'BUY', lot, entry = null, exit = null, pips = null }) {
  const { pipValue, pipSize } = inst(pair);
  if (!lot || lot <= 0) return { error: 'Enter lot size' };
  let dist = pips;
  if (entry !== null && exit !== null && entry !== undefined && exit !== undefined) {
    const buy = direction === 'BUY' || direction === 'LONG';
    dist = ((buy ? exit - entry : entry - exit)) / pipSize;
  }
  if (dist === null || dist === undefined) return { error: 'Enter entry + exit prices, or pips' };
  return { pips: dist, perPip: lot * pipValue, pnl: lot * dist * pipValue };
}

/** Risk:Reward tab. */
export function riskReward({ pair, direction = 'BUY', entry = null, sl = null, tp = null, lot = null }) {
  const { pipValue } = inst(pair);
  const slR = resolveDistance(pair, direction, entry, sl, 'SL');
  if (slR.error) return slR;
  const tpR = resolveDistance(pair, direction, entry, tp, 'TP');
  if (tpR.error) return tpR;
  const rr = tpR.pips / slR.pips;
  return {
    slPips: slR.pips, tpPips: tpR.pips, rr,
    breakevenWinRate: breakevenWinRate(rr),
    maxLoss: lot ? lot * slR.pips * pipValue : null,
    maxProfit: lot ? lot * tpR.pips * pipValue : null,
  };
}

/** Pips tab. */
export function pipsCalc({ pair, p1, p2, lot = null }) {
  const { pipValue, pipSize, digits } = inst(pair);
  if (p1 === null || p2 === null || p1 === undefined || p2 === undefined) return { error: 'Enter both prices' };
  const diff = Math.abs(p1 - p2);
  const pips = diff / pipSize;
  return {
    move: diff, digits, pips, points: pips * 10,
    dollarValue: lot ? lot * pips * pipValue : null,
  };
}

/** Win rate (%) needed to break even at a given R:R (reward/risk). */
export function breakevenWinRate(rr) {
  return rr > 0 ? (1 / (1 + rr)) * 100 : null;
}

/** Expectancy per trade in R multiples. */
export function expectancyR(winRatePct, rr) {
  const w = winRatePct / 100;
  return w * rr - (1 - w);
}

/** Compounding projector: balance after n trades at fixed risk% and R:R/winrate (expected value path). */
export function compound({ balance, riskPct, rr, winRatePct, trades }) {
  const ev = expectancyR(winRatePct, rr); // in R
  const rows = [];
  let bal = balance;
  for (let i = 1; i <= trades; i++) {
    bal = bal * (1 + (riskPct / 100) * ev);
    if (i % Math.max(1, Math.floor(trades / 12)) === 0 || i === trades) rows.push({ trade: i, balance: bal });
  }
  return { finalBalance: bal, growthPct: balance ? ((bal - balance) / balance) * 100 : 0, evR: ev, rows };
}

/** Drawdown recovery: gain % needed to recover from a drawdown %. */
export function drawdownRecovery(ddPct) {
  if (ddPct <= 0 || ddPct >= 100) return null;
  return (ddPct / (100 - ddPct)) * 100;
}

/** Rough margin estimate: notional / leverage. Contract sizes are standard retail approximations. */
export const CONTRACT_SIZE = { XAUUSD: 100, EURUSD: 100000, GBPUSD: 100000, XAGUSD: 5000, USOIL: 1000, DXY: 1000 };
export function marginEstimate({ pair, lot, price, leverage }) {
  if (!lot || !price || !leverage) return null;
  const notional = lot * (CONTRACT_SIZE[pair] || 100000) * price;
  return { notional, margin: notional / leverage };
}

/** Auto PnL for a journal trade (when instrument known); null if not computable. */
export function tradeAutoPnl(trade) {
  const pair = (trade.symbol || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (!INSTRUMENTS[pair]) return null;
  const r = pnlCalc({
    pair, direction: trade.direction === 'SHORT' ? 'SELL' : 'BUY',
    lot: num(trade.lot), entry: num(trade.entry), exit: num(trade.exit),
  });
  return r.error ? null : r.pnl;
}

export function tradeRR(trade) {
  const entry = num(trade.entry), sl = num(trade.sl), tp = num(trade.tp);
  if (entry === null || sl === null || tp === null) return null;
  const risk = Math.abs(entry - sl), reward = Math.abs(tp - entry);
  return risk > 0 ? reward / risk : null;
}

/** Aggregate journal statistics over closed trades with numeric pnl. */
export function computeStats(trades) {
  const closed = trades.filter((t) => t.status !== 'OPEN' && num(t.pnl) !== null);
  const pnls = closed.map((t) => num(t.pnl));
  const wins = pnls.filter((p) => p > 0), losses = pnls.filter((p) => p < 0);
  const totalPnl = pnls.reduce((a, b) => a + b, 0);
  const grossWin = wins.reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
  // streaks in chronological order
  const chrono = [...closed].sort((a, b) => String(a.openTime || a.createdAt).localeCompare(String(b.openTime || b.createdAt)));
  let cur = 0, bestWin = 0, bestLoss = 0, run = 0;
  for (const t of chrono) {
    const p = num(t.pnl);
    if (p > 0) { run = run > 0 ? run + 1 : 1; bestWin = Math.max(bestWin, run); }
    else if (p < 0) { run = run < 0 ? run - 1 : -1; bestLoss = Math.max(bestLoss, -run); }
    else run = 0;
    cur = run;
  }
  // equity curve + max drawdown
  let equity = 0, peak = 0, maxDD = 0;
  const curve = chrono.map((t) => {
    equity += num(t.pnl); peak = Math.max(peak, equity);
    maxDD = Math.max(maxDD, peak - equity);
    return { date: (t.closeTime || t.openTime || t.createdAt || '').slice(0, 10), equity };
  });
  return {
    count: closed.length, openCount: trades.length - closed.length,
    totalPnl, wins: wins.length, losses: losses.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    avgWin: wins.length ? grossWin / wins.length : 0,
    avgLoss: losses.length ? -grossLoss / losses.length : 0,
    best: pnls.length ? Math.max(...pnls) : 0,
    worst: pnls.length ? Math.min(...pnls) : 0,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : (grossWin > 0 ? Infinity : 0),
    expectancy: closed.length ? totalPnl / closed.length : 0,
    currentStreak: cur, bestWinStreak: bestWin, bestLossStreak: bestLoss,
    maxDrawdown: maxDD, curve,
  };
}

/**
 * Desk ratios competitors headline (Tradervue drawdown reports,
 * Edgewonk efficiency): payoff ratio, recovery factor, longest
 * underwater stretch in trades, average holding time in minutes.
 * Nulls where the journal cannot honestly support the number.
 */
export function performanceRatios(trades) {
  const s = computeStats(trades);
  const closed = (trades || []).filter((t) => t.status !== 'OPEN' && num(t.pnl) !== null);
  let peak = 0, equity = 0, underwater = 0, longestUnderwater = 0;
  const chrono = [...closed].sort((a, b) =>
    String(a.openTime || a.createdAt).localeCompare(String(b.openTime || b.createdAt)));
  for (const t of chrono) {
    equity += num(t.pnl);
    if (equity >= peak) { peak = equity; underwater = 0; }
    else { underwater += 1; longestUnderwater = Math.max(longestUnderwater, underwater); }
  }
  const holds = chrono.map((t) => {
    const o = parseTradeDate(t.openTime), c = parseTradeDate(t.closeTime);
    return o && c && c >= o ? (c - o) / 60000 : null;
  }).filter((v) => v !== null);
  return {
    payoffRatio: s.avgLoss < 0 ? s.avgWin / Math.abs(s.avgLoss) : null,
    recoveryFactor: s.maxDrawdown > 0 ? s.totalPnl / s.maxDrawdown : null,
    longestUnderwater,
    avgHoldMinutes: holds.length ? holds.reduce((a, b) => a + b, 0) / holds.length : null,
    holdSample: holds.length,
  };
}

/* ---------------- discipline, guardrails, analytics depth ---------------- */

/** Pre-trade checklist definition — keys stored on t.checklist, labels shown in UI. */
export const CHECKLIST_ITEMS = [
  ['playbook', 'Setup in my playbook'],
  ['stopLoss', 'Stop loss defined'],
  ['sized', 'Position sized by risk'],
  ['calm', 'Calm mind — no FOMO/revenge'],
  ['trigger', 'Entry trigger confirmed'],
];

const closedWithPnl = (trades) =>
  (trades || []).filter((t) => t.status !== 'OPEN' && num(t.pnl) !== null);

/** Parse 'YYYY-MM-DD[THH:MM]' (or space separator) as local time; null if unusable. */
export function parseTradeDate(value) {
  const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  return Number.isNaN(d.getTime()) ? null : d;
}
const dateKeyOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tradeDayKey = (t) => {
  const d = parseTradeDate(t.closeTime || t.openTime || t.createdAt);
  return d ? dateKeyOf(d) : null;
};

/** Planned risk in account currency from entry/SL distance, lot and pip value; null if not computable. */
export function plannedRisk(trade) {
  const pair = (trade.symbol || '').toUpperCase().replace(/[^A-Z]/g, '');
  const meta = INSTRUMENTS[pair];
  const entry = num(trade.entry), sl = num(trade.sl), lot = num(trade.lot);
  if (!meta || entry === null || sl === null || !lot || lot <= 0) return null;
  const pips = Math.abs(entry - sl) / meta.pipSize;
  return pips > 0 ? lot * pips * meta.pipValue : null;
}

/** R-multiple: realised PnL in units of planned risk; null when risk/PnL unknown. */
export function rMultiple(trade) {
  const risk = plannedRisk(trade), pnl = num(trade.pnl);
  return risk && pnl !== null ? pnl / risk : null;
}

const R_BUCKETS = [
  ['<-1R', -Infinity, -1], ['-1 to 0R', -1, 0], ['0 to 1R', 0, 1],
  ['1 to 2R', 1, 2], ['2 to 3R', 2, 3], ['>3R', 3, Infinity],
];
/** R-multiple histogram over closed trades; trades without computable R are counted as skipped. */
export function rDistribution(trades) {
  const buckets = R_BUCKETS.map(([label, min, max]) => ({ label, min, max, count: 0 }));
  let counted = 0, skipped = 0, totalR = 0;
  for (const t of closedWithPnl(trades)) {
    const r = rMultiple(t);
    if (r === null) { skipped += 1; continue; }
    counted += 1; totalR += r;
    buckets.find((b) => r >= b.min && r < b.max).count += 1;
  }
  return { buckets, counted, skipped, totalR, avgR: counted ? totalR / counted : null };
}

const blankAgg = () => ({ trades: 0, wins: 0, pnl: 0 });
const addAgg = (a, pnl) => { a.trades += 1; a.pnl += pnl; if (pnl > 0) a.wins += 1; };
const finishAgg = (a) => ({ ...a, winRate: a.trades ? (a.wins / a.trades) * 100 : 0 });

/** PnL by weekday (Mon..Sun, from openTime), closed trades only. */
export function pnlByWeekday(trades) {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = labels.map((label) => ({ label, ...blankAgg() }));
  for (const t of closedWithPnl(trades)) {
    const d = parseTradeDate(t.openTime || t.createdAt);
    if (d) addAgg(days[(d.getDay() + 6) % 7], num(t.pnl));
  }
  return days.map(finishAgg);
}

/** PnL by hour of day (0..23, from openTime); trades with no time component are skipped. */
export function pnlByHour(trades) {
  const hours = Array.from({ length: 24 }, (_, hour) =>
    ({ hour, label: `${String(hour).padStart(2, '0')}:00`, ...blankAgg() }));
  for (const t of closedWithPnl(trades)) {
    const raw = t.openTime || t.createdAt || '';
    if (!/[T ]\d{1,2}:\d{2}/.test(raw)) continue;
    const d = parseTradeDate(raw);
    if (d) addAgg(hours[d.getHours()], num(t.pnl));
  }
  return hours.map(finishAgg);
}

/** Per-setup playbook stats, best net PnL first. avgR is null when no trade has computable R. */
export function playbookStats(trades) {
  const map = new Map();
  for (const t of closedWithPnl(trades)) {
    const setup = String(t.setup || '').trim() || 'No setup';
    if (!map.has(setup)) {
      map.set(setup, { setup, ...blankAgg(), losses: 0, grossWin: 0, grossLoss: 0, rSum: 0, rCount: 0 });
    }
    const a = map.get(setup), pnl = num(t.pnl);
    addAgg(a, pnl);
    if (pnl > 0) a.grossWin += pnl;
    else if (pnl < 0) { a.losses += 1; a.grossLoss += -pnl; }
    const r = rMultiple(t);
    if (r !== null) { a.rSum += r; a.rCount += 1; }
  }
  return [...map.values()]
    .map((a) => ({
      setup: a.setup, trades: a.trades, wins: a.wins, losses: a.losses,
      winRate: a.trades ? (a.wins / a.trades) * 100 : 0,
      netPnl: a.pnl,
      profitFactor: a.grossLoss > 0 ? a.grossWin / a.grossLoss : (a.grossWin > 0 ? Infinity : 0),
      expectancy: a.trades ? a.pnl / a.trades : 0,
      avgR: a.rCount ? a.rSum / a.rCount : null, rCount: a.rCount,
    }))
    .sort((x, y) => y.netPnl - x.netPnl);
}

/** Parse a tags field (comma/space separated string, or array) into unique lowercase tags. */
export function parseTags(tags) {
  const parts = Array.isArray(tags) ? tags : String(tags || '').split(/[,\s]+/);
  return [...new Set(parts.map((p) => String(p).trim().toLowerCase()).filter(Boolean))];
}

/** Per-tag stats sorted worst-first, so the tags costing you most surface at the top. */
export function tagStats(trades) {
  const map = new Map();
  for (const t of closedWithPnl(trades)) {
    for (const tag of parseTags(t.tags)) {
      if (!map.has(tag)) map.set(tag, { tag, ...blankAgg() });
      addAgg(map.get(tag), num(t.pnl));
    }
  }
  return [...map.values()].map(finishAgg).sort((x, y) => x.pnl - y.pnl);
}

function summarisePeriod(trades, start, end) {
  const inPeriod = closedWithPnl(trades).filter((t) => {
    const d = parseTradeDate(t.closeTime || t.openTime || t.createdAt);
    return d && d >= start && d < end;
  });
  const byDay = {};
  let pnl = 0, wins = 0;
  for (const t of inPeriod) {
    const p = num(t.pnl); pnl += p; if (p > 0) wins += 1;
    const k = tradeDayKey(t);
    byDay[k] = (byDay[k] || 0) + p;
  }
  const best = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  return {
    start: dateKeyOf(start), end: dateKeyOf(new Date(end - 86400000)),
    pnl, trades: inPeriod.length, wins,
    winRate: inPeriod.length ? (wins / inPeriod.length) * 100 : 0,
    bestDay: best ? { date: best[0], pnl: best[1] } : null,
  };
}

/** This calendar week (Mon–Sun) and this calendar month report cards. */
export function periodSummary(trades, now = new Date()) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = new Date(day); monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const nextMonday = new Date(monday); nextMonday.setDate(monday.getDate() + 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return {
    week: summarisePeriod(trades, monday, nextMonday),
    month: summarisePeriod(trades, monthStart, nextMonth),
  };
}

/**
 * Discipline score: % of trades (that have checklist data) with a full
 * checklist and no rule violation. score is null when nothing is recorded.
 */
export function disciplineScore(trades) {
  let total = 0, disciplined = 0, fullChecklist = 0, violations = 0;
  for (const t of trades || []) {
    const c = t.checklist;
    if (!c || typeof c !== 'object') continue;
    if (!CHECKLIST_ITEMS.some(([k]) => typeof c[k] === 'boolean')) continue;
    total += 1;
    const full = CHECKLIST_ITEMS.every(([k]) => c[k] === true);
    if (full) fullChecklist += 1;
    if (t.ruleViolation) violations += 1;
    if (full && !t.ruleViolation) disciplined += 1;
  }
  return {
    total, disciplined, fullChecklist, violations,
    score: total ? (disciplined / total) * 100 : null,
  };
}

/**
 * Risk guardrails for today + monthly goal progress.
 * Limits of 0 (or missing/negative) mean "off".
 */
export function guardrailStatus(trades, settings = {}, now = new Date()) {
  const limit = (v) => Math.max(0, num(v) || 0);
  const dailyLossLimit = limit(settings.dailyLossLimit);
  const maxTradesPerDay = Math.floor(limit(settings.maxTradesPerDay));
  const monthlyGoal = limit(settings.monthlyGoal);
  const today = dateKeyOf(now);
  const monthPrefix = today.slice(0, 7);
  let todayPnl = 0, tradesToday = 0, monthPnl = 0;
  for (const t of trades || []) {
    const opened = parseTradeDate(t.openTime || t.createdAt);
    if (opened && dateKeyOf(opened) === today) tradesToday += 1;
    if (t.status === 'OPEN' || num(t.pnl) === null) continue;
    const key = tradeDayKey(t);
    if (key === today) todayPnl += num(t.pnl);
    if (key && key.startsWith(monthPrefix)) monthPnl += num(t.pnl);
  }
  const lossLimitHit = dailyLossLimit > 0 && todayPnl <= -dailyLossLimit;
  const tradesLimitHit = maxTradesPerDay > 0 && tradesToday >= maxTradesPerDay;
  return {
    today, todayPnl, tradesToday, dailyLossLimit, maxTradesPerDay,
    lossLimitHit, tradesLimitHit, anyHit: lossLimitHit || tradesLimitHit,
    lossRemaining: dailyLossLimit > 0 ? dailyLossLimit + todayPnl : null,
    tradesRemaining: maxTradesPerDay > 0 ? Math.max(0, maxTradesPerDay - tradesToday) : null,
    monthPnl, monthlyGoal,
    goalProgressPct: monthlyGoal > 0 ? (monthPnl / monthlyGoal) * 100 : null,
    goalRemaining: monthlyGoal > 0 ? monthlyGoal - monthPnl : null,
    goalHit: monthlyGoal > 0 && monthPnl >= monthlyGoal,
  };
}


/* ---------------- insights, tilt meter, data safety (v1.2.0) ---------------- */

/**
 * Deterministic plain-language insights (offline "edge finder").
 * Returns up to `limit` items: { kind: 'strength'|'leak'|'trend'|'risk', title, detail, value }
 * Only claims backed by a minimum sample are surfaced.
 */
export function tradeInsights(trades, limit = 4) {
  const closed = closedWithPnl(trades)
    .sort((a,b)=>String(a.closeTime||a.openTime||a.createdAt).localeCompare(String(b.closeTime||b.openTime||b.createdAt)));
  const out = [];
  if (closed.length < 5) return out;
  const group = (keyFn) => {
    const m = new Map();
    for (const t of closed) {
      const k = keyFn(t); if (!k || k === '—') continue;
      if (!m.has(k)) m.set(k, { key:k, ...blankAgg() });
      addAgg(m.get(k), num(t.pnl));
    }
    return [...m.values()].map(finishAgg);
  };
  const best = (arr,min=3)=>arr.filter(a=>a.trades>=min).sort((a,b)=>b.pnl-a.pnl)[0];
  const worst = (arr,min=3)=>arr.filter(a=>a.trades>=min).sort((a,b)=>a.pnl-b.pnl)[0];
  const setupBest = best(group(t=>String(t.setup||'').trim()));
  if (setupBest && setupBest.pnl>0) out.push({kind:'strength',title:`${setupBest.key} is paying`,detail:`${setupBest.trades} trades · ${setupBest.winRate.toFixed(0)}% win rate. Keep taking it at planned size.`,value:setupBest.pnl});
  const emotionWorst = worst(group(t=>t.emotion));
  if (emotionWorst && emotionWorst.pnl<0) out.push({kind:'leak',title:`${emotionWorst.key} trades are leaking`,detail:`${emotionWorst.trades} trades · ${emotionWorst.winRate.toFixed(0)}% win rate. Pause or halve size in this state.`,value:emotionWorst.pnl});
  const weekday = pnlByWeekday(closed).filter(d=>d.trades>=2);
  const wdBest = best(weekday,2), wdWorst = worst(weekday,2);
  if (wdBest && wdBest.pnl>0) out.push({kind:'strength',title:`${wdBest.label} is your best day`,detail:`${wdBest.trades} trades · ${wdBest.winRate.toFixed(0)}% win rate. Protect this routine.`,value:wdBest.pnl});
  if (wdWorst && wdWorst.pnl<0 && wdWorst.label!==wdBest?.label) out.push({kind:'leak',title:`${wdWorst.label} needs caution`,detail:`${wdWorst.trades} trades · ${wdWorst.winRate.toFixed(0)}% win rate. Consider A+ setups only.`,value:wdWorst.pnl});
  const violations = closed.filter(t=>t.ruleViolation);
  if (violations.length>=2) {
    const pnl = violations.reduce((a,t)=>a+num(t.pnl),0);
    out.push({kind:'risk',title:'Rule breaks have a price',detail:`${violations.length} violation trade(s) in your history. The checklist exists for these moments.`,value:pnl});
  }
  if (closed.length>=10) {
    const recent = closed.slice(-10), prev = closed.slice(-20,-10);
    if (prev.length>=5) {
      const avg = a=>a.reduce((x,t)=>x+num(t.pnl),0)/a.length;
      const r=avg(recent), pv=avg(prev);
      out.push({kind:'trend',title:r>=pv?'Recent form is improving':'Recent form has cooled',detail:`Last 10 expectancy vs previous ${prev.length}. ${r>=pv?'Keep the process, do not size up in excitement.':'Review the last 10 before the next session.'}`,value:r-pv});
    }
  }
  const hourWorst = worst(pnlByHour(closed),3);
  if (hourWorst && hourWorst.pnl<0) out.push({kind:'leak',title:`${hourWorst.label} is a weak hour`,detail:`${hourWorst.trades} trades opened then · ${hourWorst.winRate.toFixed(0)}% win rate.`,value:hourWorst.pnl});
  return out.slice(0, limit);
}

/**
 * Tilt / risk meter for today. Score 0 (calm) .. 100 (stop).
 * Inputs: guardrail usage, today's loss streak, violations today, discipline.
 */
export function tiltStatus(trades, settings = {}, now = new Date()) {
  const g = guardrailStatus(trades, settings, now);
  const today = dateKeyOf(now);
  const todays = closedWithPnl(trades)
    .filter(t=>tradeDayKey(t)===today)
    .sort((a,b)=>String(a.closeTime||a.openTime).localeCompare(String(b.closeTime||b.openTime)));
  let lossStreak=0;
  for (let i=todays.length-1;i>=0;i--) { if (num(todays[i].pnl)<0) lossStreak++; else break; }
  const violationsToday = (trades||[]).filter(t=>t.ruleViolation && tradeDayKey(t)===today).length;
  let score=0; const reasons=[];
  if (g.lossLimitHit) { score+=55; reasons.push('daily loss limit hit'); }
  else if (g.dailyLossLimit>0 && g.todayPnl<0) { const u=Math.min(1,-g.todayPnl/g.dailyLossLimit); score+=u*40; if(u>=0.5) reasons.push('over half the daily loss limit used'); }
  if (g.tradesLimitHit) { score+=35; reasons.push('max trades reached'); }
  else if (g.maxTradesPerDay>0) score += (g.tradesToday/g.maxTradesPerDay)*18;
  if (lossStreak>=2) { score+=Math.min(30,(lossStreak-1)*12); reasons.push(`${lossStreak} losses in a row today`); }
  if (violationsToday) { score+=Math.min(24,violationsToday*12); reasons.push(`${violationsToday} rule violation(s) today`); }
  score=Math.max(0,Math.min(100,Math.round(score)));
  const level = score>=70?'stop':score>=40?'caution':'calm';
  const label = level==='stop'?'Stop — protect capital':level==='caution'?'Caution — A+ setups only':'Calm — trade your plan';
  return { score, level, label, reasons, lossStreak, violationsToday, todayPnl:g.todayPnl, tradesToday:g.tradesToday };
}

/** Backup health: age in days + status. lastBackupAt ISO string or null. */
export function backupHealth(lastBackupAt, tradeCount = 0, now = new Date()) {
  if (!tradeCount) return { status:'empty', ageDays:null, label:'No trades yet — nothing to back up' };
  const t = lastBackupAt ? Date.parse(lastBackupAt) : NaN;
  if (!Number.isFinite(t)) return { status:'never', ageDays:null, label:'No backup exported yet' };
  const ageDays = Math.max(0, Math.floor((now.getTime()-t)/86400000));
  if (ageDays>=14) return { status:'stale', ageDays, label:`Last backup ${ageDays} days ago — export a fresh one` };
  if (ageDays>=7) return { status:'due', ageDays, label:`Last backup ${ageDays} days ago — due soon` };
  return { status:'fresh', ageDays, label: ageDays===0?'Backed up today':`Last backup ${ageDays} day(s) ago` };
}

/** Rough local storage size of the journal state, in KB (for data-safety card). */
export function stateSizeKb(state) {
  try { return Math.round((JSON.stringify(state||{}).length/1024)*10)/10; } catch { return 0; }
}

/* ---------------- CSV import: own export + MT4/MT5 statements ---------------- */

const CSV_FIELDS = ['id', 'symbol', 'market', 'direction', 'status', 'openTime', 'closeTime',
  'lot', 'entry', 'exit', 'sl', 'tp', 'pnl', 'setup', 'timeframe', 'emotion', 'rating',
  'tags', 'explanation', 'doubts', 'mistakes', 'lessons'];

function splitCsvRows(text, delimiter) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const mtNum = (v) => {
  const s = String(v ?? '').trim().replace(/\s/g, '');
  if (!s) return null;
  const neg = /^\(.*\)$/.test(s);
  const n = num(neg ? s.slice(1, -1) : s);
  return n === null ? null : (neg ? -n : n);
};

/** MT times ('2026.01.05 10:30:00', '2026-01-05 10:30') -> 'YYYY-MM-DDTHH:MM'; '' if unknown. */
export function normalizeMtTime(value) {
  const s = String(value || '').trim();
  let m = s.match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (!m) {
    const dmy = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (dmy) m = [null, dmy[3], dmy[2], dmy[1], dmy[4], dmy[5]];
  }
  if (!m) return '';
  const pad = (v) => String(v).padStart(2, '0');
  return `${m[1]}-${pad(m[2])}-${pad(m[3])}T${pad(m[4] || 0)}:${pad(m[5] || 0)}`;
}

const inferMarket = (symbol) =>
  /XAU|XAG|OIL|GOLD|SILVER/.test(symbol) ? 'Commodities' : 'Forex';

/**
 * Parse a trades CSV: DCT Trade Journal's own export, or an MT4/MT5 statement
 * (Ticket/Position, Open Time/Time, Type, Size/Volume, Item/Symbol, Price,
 * S/L, T/P, Close Time/Time, Close Price/Price, Profit, Comment).
 * Balance/credit rows are skipped. Returns plain trade objects.
 */
export function parseTradesCsv(text) {
  const clean = String(text || '').replace(/^﻿/, '');
  const firstLine = clean.split('\n').find((l) => l.trim()) || '';
  const delimiter = ['\t', ';', ','].sort((a, b) =>
    firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = splitCsvRows(clean, delimiter).filter((r) => r.some((c) => c.trim()));
  const norm = (h) => String(h || '').trim().toLowerCase();
  // Header may sit below account-info preamble rows in MT statements.
  const headIdx = rows.findIndex((r) => {
    const hs = r.map(norm);
    return (hs.includes('symbol') && (hs.includes('pnl') || hs.includes('profit')))
      || hs.includes('ticket') || hs.includes('position');
  });
  if (headIdx < 0) return [];
  const head = rows[headIdx].map(norm);
  const body = rows.slice(headIdx + 1).filter((r) => r.length > 1);
  const isMt = head.includes('profit') && (head.includes('item') || head.includes('ticket')
    || head.includes('position') || head.includes('size') || head.includes('volume'));

  if (!isMt) {
    return body.map((r) => {
      const t = {};
      head.forEach((h, i) => { if (CSV_FIELDS.includes(h)) t[h] = r[i] ?? ''; });
      for (const k of ['lot', 'entry', 'exit', 'sl', 'tp', 'pnl', 'rating']) t[k] = num(t[k]);
      t.symbol = (t.symbol || 'XAUUSD').toUpperCase();
      t.direction = String(t.direction || 'LONG').toUpperCase() === 'SHORT' ? 'SHORT' : 'LONG';
      t.status = String(t.status || 'CLOSED').toUpperCase() === 'OPEN' ? 'OPEN' : 'CLOSED';
      return t;
    });
  }

  // MT columns; duplicate headers (Price/Time twice) resolve positionally:
  // first occurrence = open side, second = close side.
  const idx = (names, occurrence = 0) => {
    let seen = 0;
    for (let i = 0; i < head.length; i++) {
      if (names.includes(head[i])) { if (seen === occurrence) return i; seen += 1; }
    }
    return -1;
  };
  const col = {
    openTime: idx(['open time', 'time'], 0),
    closeTime: idx(['close time']) >= 0 ? idx(['close time']) : idx(['time'], 1),
    type: idx(['type']),
    size: idx(['size', 'volume']),
    symbol: idx(['item', 'symbol']),
    entry: idx(['price'], 0),
    exit: idx(['close price']) >= 0 ? idx(['close price']) : idx(['price'], 1),
    sl: idx(['s/l', 'sl', 'stop loss']),
    tp: idx(['t/p', 'tp', 'take profit']),
    profit: idx(['profit']),
    comment: idx(['comment']),
  };
  const cell = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '');
  const priceOrNull = (v) => { const n = mtNum(v); return n === 0 ? null : n; };

  const trades = [];
  for (const r of body) {
    const type = cell(r, col.type).toLowerCase();
    if (!type.startsWith('buy') && !type.startsWith('sell')) continue; // balance/credit/etc.
    const symbol = cell(r, col.symbol).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'XAUUSD';
    const closeTime = normalizeMtTime(cell(r, col.closeTime));
    const comment = cell(r, col.comment);
    trades.push({
      symbol,
      market: inferMarket(symbol),
      direction: type.startsWith('sell') ? 'SHORT' : 'LONG',
      status: closeTime ? 'CLOSED' : 'OPEN',
      openTime: normalizeMtTime(cell(r, col.openTime)),
      closeTime,
      lot: mtNum(cell(r, col.size)),
      entry: mtNum(cell(r, col.entry)),
      exit: mtNum(cell(r, col.exit)),
      sl: priceOrNull(cell(r, col.sl)),
      tp: priceOrNull(cell(r, col.tp)),
      pnl: mtNum(cell(r, col.profit)),
      setup: '', timeframe: '', emotion: '', rating: 0, tags: 'mt-import',
      explanation: comment, doubts: '', mistakes: '', lessons: '',
    });
  }
  return trades;
}

export const fmtMoney = (v, currency = '$') => {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const sign = v < 0 ? '-' : '';
  return `${sign}${currency}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
export const fmtSigned = (v, currency = '$') =>
  v === null || v === undefined || !Number.isFinite(v) ? '—' : (v > 0 ? '+' : '') + fmtMoney(v, currency);
export const fmtLot = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(2));
