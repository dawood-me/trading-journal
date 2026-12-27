import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lotSize, pnlCalc, riskReward, pipsCalc, breakevenWinRate,
  drawdownRecovery, compound, marginEstimate, computeStats, tradeAutoPnl,
} from '../js/calc.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !~= ${b}`);

test('lot size: XAUUSD $5000, 1% risk, 50 pip SL (prototype formula)', () => {
  const r = lotSize({ pair: 'XAUUSD', balance: 5000, riskPct: 1, sl: 50 });
  near(r.riskAmt, 50); near(r.lot, 0.1); near(r.perPip, 1); near(r.maxLoss, 50);
});

test('lot size: price-based SL/TP BUY gold 2650 -> SL 2645 TP 2660', () => {
  const r = lotSize({ pair: 'XAUUSD', direction: 'BUY', balance: 10000, riskPct: 2, entry: 2650, sl: 2645, tp: 2660 });
  near(r.slPips, 50); near(r.tpPips, 100); near(r.lot, 0.4); near(r.rr, 2); near(r.tpProfit, 400);
});

test('lot size: SELL EURUSD, SL above entry; wrong side errors', () => {
  const ok = lotSize({ pair: 'EURUSD', direction: 'SELL', balance: 1000, riskPct: 1, entry: 1.1, sl: 1.105 });
  near(ok.slPips, 50); near(ok.lot, 0.02);
  const bad = lotSize({ pair: 'EURUSD', direction: 'BUY', balance: 1000, riskPct: 1, entry: 1.1, sl: 1.105 });
  assert.match(bad.error, /below/);
});

test('pnl: gold long 0.5 lot 2650->2660 = +$500; short inverse', () => {
  near(pnlCalc({ pair: 'XAUUSD', direction: 'BUY', lot: 0.5, entry: 2650, exit: 2660 }).pnl, 500);
  near(pnlCalc({ pair: 'XAUUSD', direction: 'SELL', lot: 0.5, entry: 2650, exit: 2660 }).pnl, -500);
  near(pnlCalc({ pair: 'EURUSD', lot: 1, pips: -25 }).pnl, -250);
});

test('risk:reward + breakeven win rate', () => {
  const r = riskReward({ pair: 'GBPUSD', entry: 1.27, sl: 1.265, tp: 1.285, lot: 0.2 });
  near(r.rr, 3); near(r.breakevenWinRate, 25); near(r.maxLoss, 100); near(r.maxProfit, 300);
  near(breakevenWinRate(1), 50); near(breakevenWinRate(2), 100 / 3);
});

test('pips: XAGUSD pip_value 50, DXY pip_value 1', () => {
  const s = pipsCalc({ pair: 'XAGUSD', p1: 31.5, p2: 32.0, lot: 0.1 });
  near(s.pips, 50); near(s.points, 500); near(s.dollarValue, 250);
  near(pipsCalc({ pair: 'DXY', p1: 104, p2: 104.5, lot: 1 }).dollarValue, 500);
});

test('drawdown recovery: 50% needs 100%, 20% needs 25%', () => {
  near(drawdownRecovery(50), 100); near(drawdownRecovery(20), 25);
  assert.equal(drawdownRecovery(100), null);
});

test('compound: positive expectancy grows, negative shrinks', () => {
  const up = compound({ balance: 1000, riskPct: 1, rr: 2, winRatePct: 50, trades: 100 });
  assert.ok(up.finalBalance > 1000); near(up.evR, 0.5);
  const down = compound({ balance: 1000, riskPct: 1, rr: 1, winRatePct: 40, trades: 100 });
  assert.ok(down.finalBalance < 1000);
});

test('margin estimate gold 0.1 lot @2650, 1:100', () => {
  const m = marginEstimate({ pair: 'XAUUSD', lot: 0.1, price: 2650, leverage: 100 });
  near(m.notional, 26500); near(m.margin, 265);
});

test('stats: winrate, PF, streaks, drawdown', () => {
  const trades = [100, -50, 200, -30, -20, 80].map((pnl, i) => ({
    status: 'CLOSED', pnl, openTime: `2026-01-0${i + 1}T10:00`, createdAt: `2026-01-0${i + 1}`,
  }));
  const s = computeStats(trades);
  near(s.totalPnl, 280); near(s.winRate, 50); near(s.profitFactor, 3.8);
  assert.equal(s.currentStreak, 1); assert.equal(s.bestLossStreak, 2);
  near(s.maxDrawdown, 50); near(s.expectancy, 280 / 6);
});

test('trade auto pnl from journal fields', () => {
  near(tradeAutoPnl({ symbol: 'XAUUSD', direction: 'LONG', lot: 0.1, entry: 2650, exit: 2640 }), -100);
  assert.equal(tradeAutoPnl({ symbol: 'BTCUSD', direction: 'LONG', lot: 1, entry: 1, exit: 2 }), null);
});
