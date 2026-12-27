// Dependency-free canvas charts (works offline in Electron + web).
// Palette aligned with the app theme: blue→cyan accent, soft green/red,
// hairline blue-tinted grid, muted labels.
const BLUE = '#4f83cc', CYAN = '#7aa5d8';
const GREEN = '#3fb97a', RED = '#e05d5d';
const GRID = 'rgba(148,178,219,.10)', TEXT = '#8fa3bd', INK = '#e8eef7';
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

/* ---------------- shared plumbing: state, tooltip, resize ---------------- */

const state = new WeakMap();   // canvas -> { type, args, hover, geom, wired }
const registry = new Set();    // canvases to redraw on resize (pruned when detached)
let tip = null, tipOwner = null, resizeTimer = null, resizeWired = false;

function ensureTip() {
  if (tip) return tip;
  tip = document.createElement('div');
  tip.className = 'chart-tip';
  // Inline essentials so it looks right even before/without app CSS for .chart-tip.
  Object.assign(tip.style, {
    position: 'fixed', left: '0', top: '0', zIndex: '9999',
    pointerEvents: 'none', opacity: '0', visibility: 'hidden',
    transition: 'opacity .12s ease', whiteSpace: 'nowrap',
    background: 'rgba(13,20,38,.94)', color: INK,
    border: '1px solid rgba(148,178,255,.20)', borderRadius: '10px',
    padding: '7px 10px', boxShadow: '0 10px 28px rgba(2,6,18,.45)',
    font: `12px ${FONT}`, fontVariantNumeric: 'tabular-nums', lineHeight: '1.35',
  });
  document.body.appendChild(tip);
  return tip;
}

function showTip(canvas, title, value, color, clientX, clientY) {
  const el = ensureTip();
  tipOwner = canvas;
  el.textContent = '';
  const t = document.createElement('div');
  t.textContent = title;
  Object.assign(t.style, { color: TEXT, fontSize: '11px' });
  const v = document.createElement('div');
  v.textContent = value;
  Object.assign(v.style, { color: color || INK, fontWeight: '600', fontSize: '13px' });
  el.append(t, v);
  el.style.visibility = 'visible';
  el.style.opacity = '1';
  moveTip(clientX, clientY);
}

function moveTip(clientX, clientY) {
  if (!tip || tip.style.opacity !== '1') return;
  const pad = 8, w = tip.offsetWidth, h = tip.offsetHeight;
  let x = clientX + 14, y = clientY - h - 12;
  if (x + w > window.innerWidth - pad) x = clientX - w - 14;
  if (y < pad) y = clientY + 16;
  tip.style.left = `${Math.max(pad, x)}px`;
  tip.style.top = `${Math.max(pad, Math.min(y, window.innerHeight - h - pad))}px`;
}

function hideTip(canvas) {
  if (tip && (!canvas || tipOwner === canvas)) {
    tip.style.opacity = '0';
    tip.style.visibility = 'hidden';
    tipOwner = null;
  }
}

function ensureResize() {
  if (resizeWired || typeof window === 'undefined') return;
  resizeWired = true;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      hideTip();
      for (const canvas of [...registry]) {
        if (!canvas.isConnected) { registry.delete(canvas); continue; }
        const s = state.get(canvas);
        if (!s) { registry.delete(canvas); continue; }
        if (canvas.getBoundingClientRect().width === 0) continue; // hidden: keep last frame
        s.hover = null;
        draw(canvas);
      }
    }, 120);
  }, { passive: true });
}

function wireHover(canvas) {
  const s = state.get(canvas);
  if (s.wired) return;
  s.wired = true;
  canvas.style.cursor = 'crosshair';
  canvas.style.touchAction = 'pan-y';

  const onMove = (e) => {
    const st = state.get(canvas);
    if (!st || !st.geom) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const hit = hitTest(st, x, y);
    if (hit === null) {
      if (st.hover !== null) { st.hover = null; draw(canvas); }
      hideTip(canvas);
      return;
    }
    if (hit !== st.hover) {
      st.hover = hit;
      draw(canvas);
      const [title, value, color] = tipContent(st, hit);
      showTip(canvas, title, value, color, e.clientX, e.clientY);
    } else {
      moveTip(e.clientX, e.clientY);
    }
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  canvas.addEventListener('pointerleave', () => {
    const st = state.get(canvas);
    if (st && st.hover !== null) { st.hover = null; draw(canvas); }
    hideTip(canvas);
  });
}

function hitTest(s, x, y) {
  const g = s.geom;
  if (y < g.pad.t - 6 || y > g.h - g.pad.b + 6) return null;
  if (s.type === 'line') {
    if (!g.xs.length) return null;
    let best = 0, bestD = Infinity;
    g.xs.forEach((px, i) => { const d = Math.abs(px - x); if (d < bestD) { bestD = d; best = i; } });
    return best;
  }
  if (s.type === 'bar') {
    if (x < g.pad.l || x > g.w - g.pad.r) return null;
    const i = Math.floor((x - g.pad.l) / g.slot);
    return Math.max(0, Math.min(g.count - 1, i));
  }
  return null;
}

function tipContent(s, i) {
  if (s.type === 'line') {
    const [points, fmt] = s.args, p = points[i];
    return [p.date || `Point ${i + 1}`, fmt(p.equity), p.equity >= 0 ? GREEN : RED];
  }
  const [data, fmt] = s.args, d = data[i];
  return [d.label || '', fmt(d.value), d.value >= 0 ? GREEN : RED];
}

function register(canvas, type, args) {
  if (!canvas) return;
  let s = state.get(canvas);
  if (!s) { s = { hover: null, geom: null, wired: false }; state.set(canvas, s); }
  s.type = type; s.args = args; s.hover = null;
  for (const c of [...registry]) if (!c.isConnected) registry.delete(c);
  registry.add(canvas);
  ensureResize();
  if (type !== 'donut') wireHover(canvas);
  hideTip(canvas);
  draw(canvas);
}

function draw(canvas) {
  const s = state.get(canvas);
  if (!s) return;
  if (s.type === 'line') drawLine(canvas, s);
  else if (s.type === 'bar') drawBars(canvas, s);
  else drawDonut(canvas, s);
}

/* ---------------- canvas helpers ---------------- */

function setup(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(200, rect.width || 280), h = Math.max(140, rect.height || 220);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  setFont(ctx);
  return { ctx, w, h };
}

function setFont(ctx, weight = 400, size = 11, color = TEXT) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  try { ctx.fontVariantNumeric = 'tabular-nums'; } catch { /* older engines */ }
  ctx.fillStyle = color;
}

function empty(ctx, w, h, msg, short) {
  setFont(ctx);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(ctx.measureText(msg).width > w - 32 && short ? short : msg, w / 2, h / 2);
  ctx.textBaseline = 'alphabetic';
}

// Rounded-rect path (own implementation: older Electron lacks ctx.roundRect).
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function labelPad(ctx, labels, min = 44, max = 88) {
  setFont(ctx);
  const widest = Math.max(0, ...labels.map((l) => ctx.measureText(l).width));
  return Math.max(min, Math.min(max, widest + 16));
}

/* Round axis ticks (1/2/5 x 10^n) covering [min,max] — desk charts
   never label an axis $1,137.42. Pure + unit-tested. */
export function niceTicks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || count < 2) return [];
  if (min === max) { min -= 1; max += 1; }
  const rawStep = (max - min) / (count - 1);
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rawStep) || 10 * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e9) / 1e9);
  return ticks;
}

/* ---------------- line chart ---------------- */

// Catmull-Rom → cubic bezier, control-point Y clamped to the segment's
// endpoint range so the curve never invents values beyond the data.
function smoothPath(ctx, pts) {
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const lo = Math.min(p1.y, p2.y), hi = Math.max(p1.y, p2.y);
    const clampY = (v) => Math.max(lo, Math.min(hi, v));
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6, clampY(p1.y + (p2.y - p0.y) / 6),
      p2.x - (p3.x - p1.x) / 6, clampY(p2.y - (p3.y - p1.y) / 6),
      p2.x, p2.y,
    );
  }
}

function drawLine(canvas, s) {
  const [points, fmt] = s.args;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  s.geom = null;
  if (!points.length) {
    canvas.setAttribute('aria-label', 'Equity curve: no closed trades yet');
    return empty(ctx, w, h, 'No closed trades yet — your equity curve will appear here.', 'No closed trades yet.');
  }

  const vals = [0, ...points.map((p) => p.equity)];
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 10; max += 10; }
  const spanPad = (max - min) * 0.08;
  min -= spanPad; max += spanPad;

  const ticks = niceTicks(min, max, 5);
  min = Math.min(min, ticks[0]); max = Math.max(max, ticks[ticks.length - 1]);
  const pad = { l: labelPad(ctx, ticks.map(fmt)), r: 18, t: 16, b: 28 };
  const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
  const X = (i) => (points.length === 1 ? pad.l + plotW / 2 : pad.l + (i / (points.length - 1)) * plotW);
  const Y = (v) => pad.t + (1 - (v - min) / (max - min)) * plotH;
  const pts = points.map((p, i) => ({ x: X(i), y: Y(p.equity) }));
  s.geom = { pad, w, h, xs: pts.map((p) => p.x) };

  // grid + y labels
  ctx.lineWidth = 1;
  ticks.forEach((v) => {
    const y = Math.round(Y(v)) + 0.5;
    ctx.strokeStyle = GRID;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    setFont(ctx); ctx.textAlign = 'right';
    ctx.fillText(fmt(v), pad.l - 8, Y(v) + 4);
  });

  // dashed zero line
  if (min < 0 && max > 0) {
    ctx.strokeStyle = 'rgba(148,178,255,.38)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (pts.length > 1) {
    // gradient area fill
    const area = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
    area.addColorStop(0, 'rgba(79,131,204,.20)');
    area.addColorStop(1, 'rgba(79,131,204,0)');
    ctx.beginPath();
    smoothPath(ctx, pts);
    ctx.lineTo(pts[pts.length - 1].x, h - pad.b);
    ctx.lineTo(pts[0].x, h - pad.b);
    ctx.closePath();
    ctx.fillStyle = area; ctx.fill();

    // line: one precise steel stroke, no glow (terminal, not arcade)
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); smoothPath(ctx, pts);
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
    // peak marker: highest equity point, labelled like a desk chart
    const peakI = points.reduce((bi, p, i) => (p.equity > points[bi].equity ? i : bi), 0);
    if (peakI !== points.length - 1 && points[peakI].equity > 0) {
      const pp = pts[peakI];
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, 3, 0, Math.PI * 2); ctx.fill();
      setFont(ctx, 600, 10.5, TEXT); ctx.textAlign = 'center';
      ctx.fillText(`peak ${fmt(points[peakI].equity)}`, pp.x, Math.max(pad.t + 4, pp.y - 9));
    }
  }

  // hover crosshair + point
  if (s.hover !== null && pts[s.hover]) {
    const p = pts[s.hover];
    ctx.strokeStyle = 'rgba(148,178,255,.35)';
    ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p.x, pad.t); ctx.lineTo(p.x, h - pad.b); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(122,165,216,.20)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
  }

  // end dot with halo + value pill
  const last = points[points.length - 1], lp = pts[pts.length - 1];
  const endColor = last.equity >= 0 ? GREEN : RED;
  ctx.fillStyle = last.equity >= 0 ? 'rgba(47,191,113,.20)' : 'rgba(240,82,79,.20)';
  ctx.beginPath(); ctx.arc(lp.x, lp.y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = endColor;
  ctx.beginPath(); ctx.arc(lp.x, lp.y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.stroke();

  const label = fmt(last.equity);
  setFont(ctx, 600, 11, INK);
  const tw = ctx.measureText(label).width, pw = tw + 14, ph = 20;
  const px = Math.max(pad.l, Math.min(lp.x - pw / 2, w - pad.r - pw));
  const py = lp.y - ph - 12 >= pad.t - 6 ? lp.y - ph - 12 : lp.y + 12;
  rr(ctx, px, py, pw, ph, 7);
  ctx.fillStyle = 'rgba(13,20,38,.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(148,178,255,.22)'; ctx.lineWidth = 1; ctx.stroke();
  setFont(ctx, 600, 11, INK); ctx.textAlign = 'center';
  ctx.fillText(label, px + pw / 2, py + ph / 2 + 4);

  // x labels: first / middle / last
  setFont(ctx);
  const idx = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];
  idx.forEach((i) => {
    ctx.textAlign = i === 0 ? 'left' : i === points.length - 1 ? 'right' : 'center';
    const x = i === 0 ? pad.l : i === points.length - 1 ? w - pad.r : X(i);
    ctx.fillText(points[i].date || '', x, h - 9);
  });

  canvas.setAttribute('aria-label',
    `Equity curve, ${points.length} point${points.length === 1 ? '' : 's'}, latest ${fmt(last.equity)}`);
}

/** Equity/PnL curve: points = [{date, equity}] */
export function lineChart(canvas, points, fmt = (v) => v.toFixed(0)) {
  register(canvas, 'line', [points || [], fmt]);
}

/* ---------------- bar chart ---------------- */

// Bar path with only the outer end rounded (radius 4).
function barPath(ctx, x, y, bw, bh, positive) {
  const r = Math.min(4, bw / 2, bh);
  ctx.beginPath();
  if (positive) {
    ctx.moveTo(x, y + bh);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + bw - r, y); ctx.arcTo(x + bw, y, x + bw, y + r, r);
    ctx.lineTo(x + bw, y + bh);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + bw, y);
    ctx.lineTo(x + bw, y + bh - r); ctx.arcTo(x + bw, y + bh, x + bw - r, y + bh, r);
    ctx.lineTo(x + r, y + bh); ctx.arcTo(x, y + bh, x, y + bh - r, r);
  }
  ctx.closePath();
}

function drawBars(canvas, s) {
  const [data, fmt] = s.args;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  s.geom = null;
  if (!data.length) {
    canvas.setAttribute('aria-label', 'Daily PnL: no data yet');
    return empty(ctx, w, h, 'No daily data yet.');
  }

  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const pad = { l: labelPad(ctx, [fmt(max), fmt(-max), fmt(0)]), r: 14, t: 18, b: 30 };
  const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
  const zeroY = pad.t + plotH / 2;
  const maxBarH = plotH / 2 - 16; // headroom for the max-bar value label
  const slot = plotW / data.length;
  const bw = Math.max(3, Math.min(42, slot * 0.62));
  s.geom = { pad, w, h, slot, count: data.length };

  // gridlines + y labels (max / 0 / -max)
  ctx.lineWidth = 1;
  [max, max / 2, 0, -max / 2, -max].forEach((v) => {
    const y = Math.round(zeroY - (v / max) * maxBarH) + 0.5;
    ctx.strokeStyle = GRID;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
  });
  setFont(ctx); ctx.textAlign = 'right';
  ctx.fillText(fmt(max), pad.l - 8, zeroY - maxBarH + 4);
  ctx.fillText(fmt(0), pad.l - 8, zeroY + 4);
  ctx.fillText(fmt(-max), pad.l - 8, zeroY + maxBarH + 4);

  const maxIdx = data.reduce((bi, d, i) => (Math.abs(d.value) > Math.abs(data[bi].value) ? i : bi), 0);
  const labelStep = Math.ceil(data.length / 7);

  data.forEach((d, i) => {
    const bh = (Math.abs(d.value) / max) * maxBarH;
    const x = pad.l + i * slot + (slot - bw) / 2;
    const positive = d.value >= 0;
    const y = positive ? zeroY - bh : zeroY;
    const dim = s.hover !== null && s.hover !== i;

    ctx.save();
    if (dim) ctx.globalAlpha = 0.45;
    if (d.value === 0) {
      ctx.fillStyle = 'rgba(132,148,184,.40)';
      rr(ctx, x, zeroY - 1, bw, 2, 1); ctx.fill();
    } else {
      barPath(ctx, x, y, bw, Math.max(bh, 2), positive);
      ctx.fillStyle = positive ? GREEN : RED; ctx.fill();
      if (s.hover === i) {
        ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      }
    }
    ctx.restore();

    // value label on the biggest bar
    if (i === maxIdx && d.value !== 0) {
      setFont(ctx, 600, 11, positive ? GREEN : RED);
      ctx.textAlign = 'center';
      ctx.fillText(fmt(d.value), x + bw / 2, positive ? y - 6 : y + bh + 15);
    }

    // sparse x labels
    if (i === data.length - 1 || (i % labelStep === 0 && data.length - 1 - i >= Math.ceil(labelStep / 2))) {
      setFont(ctx); ctx.textAlign = 'center';
      const text = /^\d{4}-\d{2}-\d{2}/.test(d.label || '') ? d.label.slice(5) : (d.label || '');
      ctx.fillText(text, x + bw / 2, h - 10);
    }
  });

  // stronger zero line, drawn over bar bases
  ctx.strokeStyle = 'rgba(148,178,255,.45)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, Math.round(zeroY) + 0.5); ctx.lineTo(w - pad.r, Math.round(zeroY) + 0.5);
  ctx.stroke();

  canvas.setAttribute('aria-label',
    `Daily PnL bars, ${data.length} day${data.length === 1 ? '' : 's'}, biggest ${fmt(data[maxIdx].value)}`);
}

/** Daily PnL bars: data = [{label, value}] */
export function barChart(canvas, data, fmt = (v) => v.toFixed(0)) {
  register(canvas, 'bar', [data || [], fmt]);
}

/* ---------------- donut ---------------- */

function drawDonut(canvas, s) {
  const [wins, losses] = s.args;
  const { ctx, w, h } = setup(canvas);
  ctx.clearRect(0, 0, w, h);
  s.geom = null;
  const total = wins + losses;
  const cx = w / 2, cy = h / 2;
  const r = Math.min(w, h) / 2 - 16;
  const lw = Math.max(14, Math.min(24, r * 0.30));

  // faint track ring (also the empty state backdrop)
  ctx.lineWidth = lw; ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(148,178,255,.10)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

  if (!total) {
    canvas.setAttribute('aria-label', 'Win rate: no trades yet');
    setFont(ctx); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('No trades yet', cx, cy);
    ctx.textBaseline = 'alphabetic';
    return;
  }

  const start = -Math.PI / 2;
  const winFrac = wins / total;
  const segments = [
    { frac: winFrac, color: GREEN, from: start },
    { frac: 1 - winFrac, color: RED, from: start + winFrac * Math.PI * 2 },
  ].filter((seg) => seg.frac > 0);

  segments.forEach((seg) => {
    const sweep = seg.frac * Math.PI * 2;
    ctx.strokeStyle = seg.color; ctx.lineWidth = lw;
    if (segments.length === 1) {
      ctx.lineCap = 'butt'; // full ring: a round cap would leave a bump
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      return;
    }
    // Gap between segments; round caps extend lw/2 past each arc end,
    // so shorten by that too to keep the visible gap.
    const inset = 0.035 + (lw / 2) / r;
    const a0 = seg.from + inset, a1 = seg.from + sweep - inset;
    if (a1 <= a0) {
      // Tiny slice: draw a dot at its midpoint instead of vanishing.
      const mid = seg.from + sweep / 2;
      ctx.fillStyle = seg.color;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(mid) * r, cy + Math.sin(mid) * r, lw / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
  });

  // center: big %, label, W–L
  const pct = Math.round(winFrac * 100);
  ctx.textAlign = 'center';
  setFont(ctx, 700, 27, INK);
  ctx.fillText(`${pct}%`, cx, cy - 4);
  setFont(ctx, 600, 10, TEXT);
  try { ctx.letterSpacing = '1.5px'; } catch { /* unsupported */ }
  ctx.fillText('WIN RATE', cx, cy + 15);
  try { ctx.letterSpacing = '0px'; } catch { /* unsupported */ }
  setFont(ctx, 400, 11, TEXT);
  ctx.fillText(`${wins}W – ${losses}L`, cx, cy + 32);

  canvas.setAttribute('aria-label', `Win rate ${pct}%, ${wins} win${wins === 1 ? '' : 's'}, ${losses} loss${losses === 1 ? '' : 'es'}`);
}

/** Win/loss donut. */
export function donut(canvas, wins, losses) {
  register(canvas, 'donut', [wins || 0, losses || 0]);
}
