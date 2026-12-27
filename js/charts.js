// Dependency-free canvas charts (works offline in Electron + web).
const BLUE = '#3b82f6', BLUE2 = '#60a5fa', GREEN = '#22c55e', RED = '#ef4444';
const GRID = 'rgba(148,163,184,.14)', TEXT = '#94a3b8';

function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(280, rect.width), h = Math.max(160, rect.height || 220);
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '11px system-ui, sans-serif';
  return { ctx, w, h };
}

function empty(ctx, w, h, msg) {
  ctx.fillStyle = TEXT; ctx.textAlign = 'center';
  ctx.fillText(msg, w / 2, h / 2);
}

/** Equity/PnL curve: points = [{date, equity}] */
export function lineChart(canvas, points, fmt = (v) => v.toFixed(0)) {
  if (!canvas) return;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  if (!points.length) return empty(ctx, w, h, 'No closed trades yet — your equity curve will appear here.');
  const pad = { l: 56, r: 14, t: 14, b: 26 };
  const vals = [0, ...points.map((p) => p.equity)];
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 10; max += 10; }
  const X = (i) => pad.l + (i / Math.max(1, points.length - 1 || 1)) * (w - pad.l - pad.r) * (points.length === 1 ? 0 : 1) + (points.length === 1 ? (w - pad.l - pad.r) / 2 : 0);
  const Y = (v) => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b);
  // grid + y labels
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = min + ((max - min) * i) / 4, y = Y(v);
    ctx.strokeStyle = GRID; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    ctx.fillStyle = TEXT; ctx.fillText(fmt(v), pad.l - 8, y + 4);
  }
  // zero line
  if (min < 0 && max > 0) {
    ctx.strokeStyle = 'rgba(226,232,240,.35)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); ctx.stroke(); ctx.setLineDash([]);
  }
  // area + line
  const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
  grad.addColorStop(0, 'rgba(59,130,246,.35)'); grad.addColorStop(1, 'rgba(59,130,246,0)');
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.equity)) : ctx.moveTo(X(i), Y(p.equity))));
  ctx.strokeStyle = BLUE; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineTo(X(points.length - 1), h - pad.b); ctx.lineTo(X(0), h - pad.b); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  // last point + x labels
  const last = points[points.length - 1];
  ctx.fillStyle = last.equity >= 0 ? GREEN : RED;
  ctx.beginPath(); ctx.arc(X(points.length - 1), Y(last.equity), 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = TEXT; ctx.textAlign = 'left';
  ctx.fillText(points[0].date || '', pad.l, h - 8);
  ctx.textAlign = 'right';
  ctx.fillText(last.date || '', w - pad.r, h - 8);
}

/** Daily PnL bars: data = [{label, value}] */
export function barChart(canvas, data, fmt = (v) => v.toFixed(0)) {
  if (!canvas) return;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  if (!data.length) return empty(ctx, w, h, 'No daily data yet.');
  const pad = { l: 52, r: 12, t: 14, b: 30 };
  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const zeroY = pad.t + (h - pad.t - pad.b) / 2;
  const slot = (w - pad.l - pad.r) / data.length;
  const bw = Math.min(42, slot * 0.62);
  ctx.strokeStyle = GRID;
  ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(w - pad.r, zeroY); ctx.stroke();
  ctx.fillStyle = TEXT; ctx.textAlign = 'right';
  ctx.fillText(fmt(max), pad.l - 8, pad.t + 4);
  ctx.fillText(fmt(-max), pad.l - 8, h - pad.b);
  data.forEach((d, i) => {
    const bh = (Math.abs(d.value) / max) * ((h - pad.t - pad.b) / 2);
    const x = pad.l + i * slot + (slot - bw) / 2;
    ctx.fillStyle = d.value >= 0 ? GREEN : RED;
    const y = d.value >= 0 ? zeroY - bh : zeroY;
    ctx.beginPath(); ctx.roundRect(x, y, bw, Math.max(2, bh), 3); ctx.fill();
    if (data.length <= 14 || i % Math.ceil(data.length / 14) === 0) {
      ctx.fillStyle = TEXT; ctx.textAlign = 'center';
      ctx.fillText(d.label.slice(5), x + bw / 2, h - 10);
    }
  });
}

/** Horizontal breakdown bars rendered as DOM-friendly data is handled in app.js;
    this draws a simple donut for win/loss. */
export function donut(canvas, wins, losses) {
  if (!canvas) return;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  const total = wins + losses;
  if (!total) return empty(ctx, w, h, 'No trades yet.');
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 18;
  const winAngle = (wins / total) * Math.PI * 2;
  ctx.lineWidth = 20;
  ctx.strokeStyle = RED;
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GREEN;
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + winAngle); ctx.stroke();
  ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`${((wins / total) * 100).toFixed(0)}%`, cx, cy + 2);
  ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = TEXT;
  ctx.fillText('win rate', cx, cy + 20);
}
