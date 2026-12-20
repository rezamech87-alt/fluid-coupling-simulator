import { t, fmt } from './i18n.js';
import { torqueAtSlip } from '../sim/physics.js';
import { MODEL, TN } from '../data/fludexData.js';

/**
 * Lightweight canvas charts synchronised with the simulation clock.
 * History is sampled at 20 Hz of simulation time; time charts show a rolling 30 s window.
 */
const C = {
  in: '#5aa9ff', out: '#ffb347', loss: '#ff5f57', load: '#9aa4b2', slip: '#c792ff', temp: '#ff8a3d',
  grid: 'rgba(160,180,210,0.10)', axis: 'rgba(190,205,225,0.55)', text: '#a9b6c7', plug: '#ff4d4d', cont: '#e8c547',
};
const WINDOW = 30;

export function createHistory() {
  const cap = 20 * 400;
  const keys = ['t', 'n1', 'n2', 'Tin', 'Tout', 'Tload', 'slip', 'Pin', 'Pout', 'Ploss', 'temp'];
  const buf = Object.fromEntries(keys.map((k) => [k, new Float32Array(cap)]));
  let n = 0, head = 0, lastT = -1;
  const startup = { active: false, t0: 0, pts: [], done: [] };
  function push(r) {
    if (lastT >= 0 && r.t - lastT < 0.05) return;
    lastT = r.t;
    for (const k of keys) buf[k][head] = k === 't' ? r.t : r[k] ?? 0;
    // a blocked output shows its momentary braking torque as a spike; cap it so the axis stays readable
    buf.Tload[head] = Math.min(buf.Tload[head], Math.max(r.Tin, r.Tout, 0) * 1.25 + 50);
    head = (head + 1) % cap;
    n = Math.min(cap, n + 1);
    // startup curve recording
    if (startup.active) {
      startup.pts.push([r.t - startup.t0, r.n1, r.n2]);
      const settled = r.n1 > 50 && Math.abs(r.n1 - r.n2) / r.n1 < 0.08 && r.t - startup.t0 > 2;
      if (settled || r.t - startup.t0 > 40 || !r.motorOn) {
        if (settled) for (let i = 0; i < 20; i++) startup.pts.push([r.t - startup.t0 + i * 0.05, r.n1, r.n2]);
        startup.active = false;
        startup.done = startup.pts;
      }
    }
  }
  function beginStartup(t0) {
    startup.active = true; startup.t0 = t0; startup.pts = [];
  }
  function clear() { n = 0; head = 0; lastT = -1; startup.done = []; startup.pts = []; startup.active = false; }
  function series(k) {
    const out = new Array(n);
    const s = (head - n + cap) % cap;
    for (let i = 0; i < n; i++) out[i] = buf[k][(s + i) % cap];
    return out;
  }
  return { push, series, clear, beginStartup, startup, get length() { return n; } };
}

function setup(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function frame(g, w, h, { x0, x1, y0, y1, xLabel, yUnit, yTicks = 4, xTicks = 6, xFmt = (v) => fmt(v, 0) }) {
  const L = 40, R = 8, T = 22, B = 18;
  const pw = w - L - R, ph = h - T - B;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * pw;
  const Y = (y) => T + ph - ((y - y0) / (y1 - y0)) * ph;
  g.font = '10px "JetBrains Mono", ui-monospace, monospace';
  g.fillStyle = C.text;
  g.strokeStyle = C.grid;
  g.lineWidth = 1;
  for (let i = 0; i <= yTicks; i++) {
    const v = y0 + ((y1 - y0) * i) / yTicks, y = Y(v);
    g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke();
    g.textAlign = 'right';
    g.fillText(fmt(v, Math.abs(y1 - y0) < 10 ? 1 : 0), L - 4, y + 3);
  }
  for (let i = 0; i <= xTicks; i++) {
    const v = x0 + ((x1 - x0) * i) / xTicks, x = X(v);
    g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + ph); g.stroke();
    g.textAlign = 'center';
    g.fillText(xFmt(v), x, h - 5);
  }
  g.strokeStyle = C.axis;
  g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.textAlign = 'left';
  g.fillText(yUnit, 4, 12);
  if (xLabel) { g.textAlign = 'right'; g.fillStyle = 'rgba(141,154,171,0.85)'; g.fillText(xLabel, L + pw - 3, T + ph - 5); g.fillStyle = C.text; }
  return { X, Y, L, T, pw, ph };
}

function line(g, X, Y, xs, ys, color, width = 1.6, dash) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.setLineDash(dash || []);
  g.beginPath();
  let started = false;
  for (let i = 0; i < xs.length; i++) {
    const x = X(xs[i]), y = Y(ys[i]);
    if (!Number.isFinite(y)) continue;
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
  g.stroke();
  g.setLineDash([]);
}

function legend(g, items, x, y) {
  g.font = '10px Inter, system-ui, sans-serif';
  g.textAlign = 'left';
  let cx = x;
  for (const [label, color, dashed] of items) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.setLineDash(dashed ? [4, 3] : []);
    g.beginPath(); g.moveTo(cx, y - 3); g.lineTo(cx + 12, y - 3); g.stroke();
    g.setLineDash([]);
    g.fillStyle = C.text;
    g.fillText(label, cx + 16, y);
    cx += 22 + g.measureText(label).width;
  }
}

export function createCharts(container, history, getState) {
  const defs = [
    { id: 'speed', title: 'ch.speed', unit: 'rpm' },
    { id: 'torque', title: 'ch.torque', unit: 'N·m' },
    { id: 'slip', title: 'ch.slip', unit: '%' },
    { id: 'power', title: 'ch.power', unit: 'kW' },
    { id: 'temp', title: 'ch.temp', unit: '°C' },
    { id: 'ts', title: 'ch.ts', unit: 'N·m' },
    { id: 'startup', title: 'ch.startup', unit: 'rpm' },
  ];
  const cards = {};
  container.innerHTML = '';
  for (const d of defs) {
    const el = document.createElement('div');
    el.className = 'chart-card';
    el.innerHTML = `<div class="chart-title"><span data-i18n="${d.title}">${t(d.title)}</span></div><canvas></canvas>`;
    container.appendChild(el);
    cards[d.id] = el.querySelector('canvas');
  }

  function timeChart(cv, keys, colors, labels, unit, opts = {}) {
    const { g, w, h } = setup(cv);
    if (w < 10) return;
    const ts = history.series('t');
    const tNow = ts.length ? ts[ts.length - 1] : 0;
    const x1 = Math.max(WINDOW, tNow), x0 = x1 - WINDOW;
    const sers = keys.map((k) => history.series(k));
    let ymax = opts.ymin ?? 1;
    let ymin = 0;
    for (const s of sers) for (let i = 0; i < s.length; i++) if (ts[i] >= x0) { ymax = Math.max(ymax, s[i]); ymin = Math.min(ymin, s[i]); }
    if (opts.fixedMax) ymax = Math.max(ymax, opts.fixedMax);
    ymax = niceMax(ymax * 1.08);
    if (ymin < 0) ymin = -niceMax(-ymin * 1.08);
    if (opts.y0 != null) ymin = opts.y0;
    const { X, Y } = frame(g, w, h, { x0, x1, y0: ymin, y1: ymax, yUnit: unit, xLabel: `${t('time')} [s]` });
    if (opts.refs) for (const [v, color, label] of opts.refs) {
      if (v > ymax) continue;
      line(g, X, Y, [x0, x1], [v, v], color, 1, [4, 4]);
      g.fillStyle = color; g.textAlign = 'right'; g.font = '9px Inter, sans-serif';
      g.fillText(label, X(x1) - 2, Y(v) - 3);
    }
    g.save();
    g.beginPath(); g.rect(X(x0), 0, X(x1) - X(x0), h); g.clip();
    sers.forEach((s, i) => line(g, X, Y, ts, s, colors[i], 1.7, opts.dashed?.[i] ? [4, 3] : null));
    g.restore();
    legend(g, labels.map((l, i) => [l, colors[i], opts.dashed?.[i]]), 46, 12);
  }

  function torqueSlip(cv) {
    const { g, w, h } = setup(cv);
    if (w < 10) return;
    const s = getState();
    const n1 = s.n1 > 100 ? s.n1 : MODEL.n_N;
    const fills = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
    let ymax = 1;
    for (const f of [...fills, s.fill]) ymax = Math.max(ymax, torqueAtSlip(n1, 1, f));
    ymax = niceMax(ymax * 1.05);
    const { X, Y } = frame(g, w, h, { x0: 0, x1: 100, y0: 0, y1: ymax, yUnit: 'N·m', xLabel: `${t('p.slip')} [%]`, xFmt: (v) => fmt(v, 0) });
    const xs = [], N = 120;
    for (let i = 0; i <= N; i++) xs.push(100 * Math.pow(i / N, 2));
    for (const f of fills) line(g, X, Y, xs, xs.map((x) => torqueAtSlip(n1, x / 100, f)), 'rgba(120,150,190,0.28)', 1);
    line(g, X, Y, xs, xs.map((x) => torqueAtSlip(n1, x / 100, s.fill)), C.in, 2);
    // load line (constant-torque conveyor) and rated torque
    line(g, X, Y, [0, 100], [s.Tload || 0, s.Tload || 0], C.load, 1, [4, 3]);
    line(g, X, Y, [0, 100], [TN, TN], 'rgba(232,197,71,0.6)', 1, [2, 3]);
    g.fillStyle = 'rgba(232,197,71,0.8)'; g.font = '9px Inter, sans-serif'; g.textAlign = 'right';
    g.fillText(`T_N ≈ ${fmt(TN, 0)} N·m`, X(100) - 2, Y(TN) - 3);
    // operating point + trace
    const sl = history.series('slip'), tq = history.series('Tout');
    const k0 = Math.max(0, sl.length - 200);
    line(g, X, Y, sl.slice(k0), tq.slice(k0), 'rgba(255,179,71,0.55)', 1.2);
    if (s.n1 > 1) {
      g.fillStyle = C.out;
      g.beginPath(); g.arc(X(Math.max(0, s.slip)), Y(s.Tout), 4.5, 0, Math.PI * 2); g.fill();
    }
    legend(g, [[`FG ${fmt(s.fill * 100, 0)} %`, C.in], ['FG 55…80 %', 'rgba(120,150,190,0.6)'], [t('opPoint'), C.out]], 46, 12);
  }

  function startupChart(cv) {
    const { g, w, h } = setup(cv);
    if (w < 10) return;
    const pts = history.startup.active ? history.startup.pts : history.startup.done;
    const tmax = Math.max(5, niceMax(pts.length ? pts[pts.length - 1][0] : 5));
    let ymax = 500;
    for (const p of pts) ymax = Math.max(ymax, p[1], p[2]);
    ymax = niceMax(ymax * 1.05);
    const { X, Y } = frame(g, w, h, { x0: 0, x1: tmax, y0: 0, y1: ymax, yUnit: 'rpm', xLabel: t('since'), xFmt: (v) => fmt(v, tmax < 10 ? 1 : 0) });
    line(g, X, Y, pts.map((p) => p[0]), pts.map((p) => p[1]), C.in, 1.8);
    line(g, X, Y, pts.map((p) => p[0]), pts.map((p) => p[2]), C.out, 1.8);
    legend(g, [[`n₁ ${t('in')}`, C.in], [`n₂ ${t('out')}`, C.out]], 46, 12);
  }

  function draw() {
    if (container.offsetParent === null) return;
    timeChart(cards.speed, ['n1', 'n2'], [C.in, C.out], [`n₁ ${t('in')}`, `n₂ ${t('out')}`], 'rpm', { ymin: 100 });
    timeChart(cards.torque, ['Tin', 'Tout', 'Tload'], [C.in, C.out, C.load], [`T₁ ${t('in')}`, `T₂ ${t('out')}`, t('load2')], 'N·m', { dashed: [false, false, true], ymin: 50 });
    timeChart(cards.slip, ['slip'], [C.slip], [`s = 100·(n₁−n₂)/n₁`], '%', { fixedMax: 5, y0: 0 });
    timeChart(cards.power, ['Pin', 'Pout', 'Ploss'], [C.in, C.out, C.loss], [`P₁ ${t('in')}`, `P₂ ${t('out')}`, `P_V ${t('loss')}`], 'kW', { ymin: 5 });
    timeChart(cards.temp, ['temp'], [C.temp], [t('ch.temp')], '°C', {
      fixedMax: 150, y0: 0, refs: [[MODEL.plugTemp, C.plug, t('plug')], [85, C.cont, t('cont')]],
    });
    torqueSlip(cards.ts);
    startupChart(cards.startup);
  }
  return { draw };
}
