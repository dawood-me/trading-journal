import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lotSize, pnlCalc, riskReward, pipsCalc, breakevenWinRate,
  drawdownRecovery, compound, marginEstimate, computeStats, tradeAutoPnl,
  plannedRisk, rMultiple, rDistribution, pnlByWeekday, pnlByHour,
  playbookStats, tagStats, periodSummary, disciplineScore, guardrailStatus,
  parseTradesCsv, normalizeMtTime,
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

/* ---- discipline, guardrails, analytics depth ---- */

// XAUUSD, 0.10 lot, entry 2650, SL 2645 -> 50 pips * $10 * 0.1 = $50 planned risk
const gold = (pnl, extra = {}) => ({
  status: 'CLOSED', symbol: 'XAUUSD', direction: 'LONG', lot: 0.1,
  entry: 2650, sl: 2645, pnl, openTime: '2026-01-05T10:00', ...extra,
});

test('planned risk + R-multiple from entry/SL/lot/pip value', () => {
  near(plannedRisk(gold(100)), 50);
  near(rMultiple(gold(100)), 2);
  near(rMultiple(gold(-50)), -1);
  assert.equal(plannedRisk({ symbol: 'BTCUSD', lot: 1, entry: 1, sl: 2 }), null);
  assert.equal(plannedRisk(gold(10, { sl: null })), null);
  assert.equal(rMultiple(gold(null)), null);
});

test('R distribution buckets + skipped count', () => {
  const trades = [-75, -50, 25, 75, 125, 200].map((p) => gold(p));
  trades.push({ status: 'CLOSED', symbol: 'BTCUSD', pnl: 500, openTime: '2026-01-05T10:00' });
  trades.push(gold(999, { status: 'OPEN' })); // open trades excluded entirely
  const d = rDistribution(trades);
  assert.deepEqual(d.buckets.map((b) => b.count), [1, 1, 1, 1, 1, 1]);
  assert.equal(d.counted, 6); assert.equal(d.skipped, 1);
  near(d.totalR, 6); near(d.avgR, 1); // -1.5 -1 +0.5 +1.5 +2.5 +4
});

test('PnL by weekday (Mon-first) and by hour, from openTime', () => {
  const trades = [
    gold(100, { openTime: '2026-01-05T10:15' }),   // Monday
    gold(-50, { openTime: '2026-01-06T10:45' }),   // Tuesday
    gold(20, { openTime: '2026-01-12T14:00' }),    // Monday
  ];
  const wd = pnlByWeekday(trades);
  assert.equal(wd[0].label, 'Mon'); near(wd[0].pnl, 120); assert.equal(wd[0].trades, 2);
  near(wd[1].pnl, -50); near(wd[1].winRate, 0);
  const hr = pnlByHour(trades);
  assert.equal(hr.length, 24);
  near(hr[10].pnl, 50); assert.equal(hr[10].trades, 2);
  near(hr[14].pnl, 20); assert.equal(hr[3].trades, 0);
});

test('playbook stats per setup, sorted by net PnL', () => {
  const trades = [
    gold(100, { setup: 'Breakout' }), gold(-50, { setup: 'Breakout' }),
    gold(-30, { setup: 'Range fade' }), gold(10, { setup: '' }),
  ];
  const [b, none, range] = playbookStats(trades);
  assert.equal(b.setup, 'Breakout'); assert.equal(b.trades, 2);
  near(b.winRate, 50); near(b.netPnl, 50); near(b.profitFactor, 2);
  near(b.expectancy, 25); near(b.avgR, 0.5); // R: +2, -1
  assert.equal(none.setup, 'No setup');
  assert.equal(range.setup, 'Range fade'); near(range.profitFactor, 0);
});

test('tag stats parse comma/space, dedupe, worst (costliest) first', () => {
  const trades = [
    gold(-80, { tags: 'news, FOMO news' }),
    gold(120, { tags: 'a+ setup' }),
    gold(-20, { tags: 'fomo' }),
  ];
  const tags = tagStats(trades);
  assert.equal(tags[0].tag, 'fomo'); near(tags[0].pnl, -100); assert.equal(tags[0].trades, 2);
  const news = tags.find((t) => t.tag === 'news');
  assert.equal(news.trades, 1); near(news.pnl, -80);
  assert.equal(tags[tags.length - 1].tag, 'setup'); near(tags[tags.length - 1].pnl, 120);
});

test('period summary: this week (Mon-Sun) and this month, best day', () => {
  const trades = [
    gold(100, { openTime: '2026-01-05T10:00', closeTime: '2026-01-05T11:00' }),
    gold(50, { openTime: '2026-01-05T12:00', closeTime: '2026-01-05T13:00' }),
    gold(-30, { openTime: '2026-01-07T10:00', closeTime: '2026-01-07T11:00' }),
    gold(999, { openTime: '2025-12-31T10:00', closeTime: '2025-12-31T11:00' }), // last week/month
    gold(200, { openTime: '2026-01-20T10:00', closeTime: '2026-01-20T11:00' }), // same month, later week
  ];
  const { week, month } = periodSummary(trades, new Date(2026, 0, 7)); // Wed 7 Jan 2026
  assert.equal(week.start, '2026-01-05'); assert.equal(week.end, '2026-01-11');
  near(week.pnl, 120); assert.equal(week.trades, 3); near(week.winRate, 200 / 3);
  assert.deepEqual(week.bestDay, { date: '2026-01-05', pnl: 150 });
  near(month.pnl, 320); assert.equal(month.trades, 4);
  assert.deepEqual(month.bestDay, { date: '2026-01-20', pnl: 200 });
});

test('discipline score: full checklist + no violation, graceful without data', () => {
  const full = { playbook: true, stopLoss: true, sized: true, calm: true, trigger: true };
  const trades = [
    gold(10, { checklist: full }),
    gold(10, { checklist: full, ruleViolation: true }),
    gold(10, { checklist: { ...full, calm: false } }),
    gold(10), // legacy trade, no checklist data -> excluded
  ];
  const d = disciplineScore(trades);
  assert.equal(d.total, 3); assert.equal(d.disciplined, 1);
  assert.equal(d.fullChecklist, 2); assert.equal(d.violations, 1);
  near(d.score, 100 / 3);
  assert.equal(disciplineScore([gold(10)]).score, null);
});

test('guardrails: daily loss limit, max trades, monthly goal', () => {
  const now = new Date(2026, 0, 7, 15, 0); // Wed 7 Jan 2026
  const trades = [
    gold(-120, { openTime: '2026-01-07T10:00', closeTime: '2026-01-07T11:00' }),
    gold(-90, { openTime: '2026-01-07T12:00', closeTime: '2026-01-07T13:00' }),
    gold(500, { openTime: '2026-01-06T10:00', closeTime: '2026-01-06T11:00' }),
  ];
  const g = guardrailStatus(trades,
    { dailyLossLimit: 200, maxTradesPerDay: 2, monthlyGoal: 1000 }, now);
  near(g.todayPnl, -210); assert.equal(g.tradesToday, 2);
  assert.equal(g.lossLimitHit, true); assert.equal(g.tradesLimitHit, true);
  assert.equal(g.anyHit, true); near(g.lossRemaining, -10);
  near(g.monthPnl, 290); near(g.goalProgressPct, 29); near(g.goalRemaining, 710);
  assert.equal(g.goalHit, false);
  const off = guardrailStatus(trades, {}, now); // 0/missing = off
  assert.equal(off.anyHit, false); assert.equal(off.goalProgressPct, null);
});

/* ---- CSV import ---- */

test('MT4 statement CSV: mapping, duplicate Price columns, balance row skipped', () => {
  const csv = [
    'Ticket,Open Time,Type,Size,Item,Price,S/L,T/P,Close Time,Price,Commission,Taxes,Swap,Profit,Comment',
    '123456,2026.01.05 10:30:00,buy,0.10,xauusd,2650.00,2645.00,2660.00,2026.01.05 12:00:00,2655.00,0.00,0.00,-1.20,50.00,breakout',
    '123457,2026.01.06 09:15:00,sell,0.20,eurusd,1.09000,0.00000,0.00000,2026.01.06 11:00:00,1.09200,0.00,0.00,0.00,-40.00,',
    '123458,2026.01.06 08:00:00,balance,0.00,,0.00,0.00,0.00,2026.01.06 08:00:00,0.00,0.00,0.00,0.00,1000.00,Deposit',
  ].join('\n');
  const trades = parseTradesCsv(csv);
  assert.equal(trades.length, 2);
  const [a, b] = trades;
  assert.equal(a.symbol, 'XAUUSD'); assert.equal(a.direction, 'LONG');
  assert.equal(a.market, 'Commodities'); assert.equal(a.status, 'CLOSED');
  assert.equal(a.openTime, '2026-01-05T10:30'); assert.equal(a.closeTime, '2026-01-05T12:00');
  near(a.lot, 0.1); near(a.entry, 2650); near(a.exit, 2655);
  near(a.sl, 2645); near(a.tp, 2660); near(a.pnl, 50);
  assert.equal(a.explanation, 'breakout');
  assert.equal(b.direction, 'SHORT'); assert.equal(b.sl, null); assert.equal(b.tp, null);
  near(b.pnl, -40);
});

test('MT5 statement CSV: Time/Position/Symbol/Volume, duplicate Time+Price', () => {
  const csv = [
    'Time,Position,Symbol,Type,Volume,Price,S/L,T/P,Time,Price,Commission,Swap,Profit',
    '2026.01.05 10:30:00,98765,GBPUSD,sell,0.15,1.27000,1.27500,1.26000,2026.01.05 14:00:00,1.26500,0.00,0.00,75.00',
  ].join('\n');
  const [t] = parseTradesCsv(csv);
  assert.equal(t.symbol, 'GBPUSD'); assert.equal(t.direction, 'SHORT');
  assert.equal(t.openTime, '2026-01-05T10:30'); assert.equal(t.closeTime, '2026-01-05T14:00');
  near(t.lot, 0.15); near(t.entry, 1.27); near(t.exit, 1.265); near(t.pnl, 75);
});

test('own DCT Trade Journal CSV still imports; MT time normalisation', () => {
  const csv = [
    'id,symbol,market,direction,status,openTime,closeTime,lot,entry,exit,sl,tp,pnl,setup,timeframe,emotion,rating,tags,explanation,doubts,mistakes,lessons',
    '"x1","XAUUSD","Forex","LONG","CLOSED","2026-01-05T10:00","2026-01-05T12:00","0.1","2650","2655","2645","2660","50","Breakout","M15","Calm","4","a+","note","","",""',
  ].join('\n');
  const [t] = parseTradesCsv(csv);
  assert.equal(t.symbol, 'XAUUSD'); assert.equal(t.direction, 'LONG');
  near(t.pnl, 50); assert.equal(t.setup, 'Breakout');
  assert.equal(normalizeMtTime('2026.01.05 10:30:00'), '2026-01-05T10:30');
  assert.equal(normalizeMtTime('05.01.2026 09:05'), '2026-01-05T09:05');
  assert.equal(normalizeMtTime(''), '');
});

import { tradeInsights, tiltStatus, backupHealth, stateSizeKb } from '../js/calc.js';

const mkTrade = (over={}) => ({ symbol:'XAUUSD', market:'Forex', direction:'LONG', status:'CLOSED',
  openTime:'2026-12-21T10:00', closeTime:'2026-12-21T11:00', pnl:100, setup:'Breakout', emotion:'Calm', ...over });

test('insights: needs minimum sample, surfaces strength + leak', () => {
  assert.deepEqual(tradeInsights([mkTrade()]), []);
  const trades = [
    ...Array.from({length:4},(_,i)=>mkTrade({pnl:120, openTime:`2026-12-${21+i}T10:00`, closeTime:`2026-12-${21+i}T11:00`})),
    ...Array.from({length:4},(_,i)=>mkTrade({pnl:-80, setup:'Range fade', emotion:'FOMO', openTime:`2026-12-${21+i}T14:00`, closeTime:`2026-12-${21+i}T15:00`})),
  ];
  const ins = tradeInsights(trades);
  assert.ok(ins.length >= 2 && ins.length <= 4);
  assert.ok(ins.some(i=>i.kind==='strength'));
  assert.ok(ins.some(i=>i.kind==='leak'));
});

test('tilt meter: calm with no trades, stop when loss limit hit', () => {
  const now = new Date(2026,11,28,12,0);
  assert.equal(tiltStatus([], {}, now).level, 'calm');
  const trades = [mkTrade({pnl:-60, openTime:'2026-12-28T10:00', closeTime:'2026-12-28T11:00'}),
                  mkTrade({pnl:-60, openTime:'2026-12-28T11:30', closeTime:'2026-12-28T12:00', ruleViolation:true})];
  const t = tiltStatus(trades, {dailyLossLimit:100, maxTradesPerDay:5}, now);
  assert.equal(t.level, 'stop'); assert.ok(t.score>=70); assert.equal(t.lossStreak,2);
});

test('backup health + state size', () => {
  const now = new Date(2026,11,28);
  assert.equal(backupHealth(null, 0, now).status, 'empty');
  assert.equal(backupHealth(null, 5, now).status, 'never');
  assert.equal(backupHealth('2026-12-28T00:00:00', 5, now).status, 'fresh');
  assert.equal(backupHealth('2026-12-01T00:00:00', 5, now).status, 'stale');
  assert.ok(stateSizeKb({trades:[mkTrade()]}) > 0);
});

import { readFileSync } from 'node:fs';
import { APP_VERSION } from '../js/version.js';

test('version is single-source: APP_VERSION matches package.json + sw cache', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(APP_VERSION, pkg.version);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes(`dct-trade-journal-v${APP_VERSION}`), 'sw cache name carries version');
});

import { niceTicks } from '../js/charts.js';

test('niceTicks: round 1/2/5 axis steps covering the range', () => {
  assert.deepEqual(niceTicks(0, 1137, 5), [0, 500, 1000, 1500]);
  assert.deepEqual(niceTicks(-312, 1284, 5), [-500, 0, 500, 1000, 1500]);
  assert.ok(niceTicks(5, 5).length >= 2);
  assert.deepEqual(niceTicks(NaN, 10), []);
});

test('lotSize: rounds DOWN to 0.01 broker step, actual risk <= planned', () => {
  const r = lotSize({ pair: 'XAUUSD', balance: 5000, riskPct: 1, sl: 50 });
  near(r.lot, 0.1); near(r.lotRounded, 0.1); near(r.actualRisk, 50);
  const r2 = lotSize({ pair: 'XAUUSD', balance: 1234, riskPct: 1, sl: 37 });
  assert.ok(r2.lotRounded <= r2.lot && r2.actualRisk <= r2.riskAmt);
  near(r2.lotRounded, 0.03);
  const tiny = lotSize({ pair: 'XAUUSD', balance: 50, riskPct: 1, sl: 50 });
  assert.equal(tiny.lotRounded, 0); // below broker minimum, UI warns
});

import { performanceRatios } from '../js/calc.js';

test('performanceRatios: payoff, recovery, underwater, hold time', () => {
  const t = (pnl, d, mins) => ({ status: 'CLOSED', pnl, openTime: `2026-12-${d}T10:00`,
    closeTime: `2026-12-${d}T${String(10 + Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}` });
  const r = performanceRatios([t(100, '01', 60), t(-40, '02', 30), t(-30, '03', 90), t(80, '04', 60)]);
  near(r.payoffRatio, 90 / 35);
  near(r.recoveryFactor, 110 / 70);
  assert.equal(r.longestUnderwater, 2);
  near(r.avgHoldMinutes, 60);
  const empty = performanceRatios([]);
  assert.equal(empty.payoffRatio, null);
  assert.equal(empty.avgHoldMinutes, null);
});
