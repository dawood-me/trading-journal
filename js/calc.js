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
  return {
    riskAmt, slPips: slR.pips, lot, perPip: lot * pipValue,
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

export const fmtMoney = (v, currency = '$') => {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const sign = v < 0 ? '-' : '';
  return `${sign}${currency}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
export const fmtSigned = (v, currency = '$') =>
  v === null || v === undefined || !Number.isFinite(v) ? '—' : (v > 0 ? '+' : '') + fmtMoney(v, currency);
export const fmtLot = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(2));
