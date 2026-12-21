import { t, fmt } from './i18n.js';
import { torqueAtSlip, compareStartups } from '../sim/physics.js';
import { MODEL, TN, COUPLING_TYPES, TYPE_IDS } from '../data/fludexData.js';

/**
 * One canvas chart at a time, synchronised with the simulation clock. History is sampled at 20 Hz of simulation time;
 * time charts show a rolling 30 s window. Colours match the value table: graphite = in, green = out, red = lost.
 */
const C = {
  in: '#1b2732', out: '#0a8472', loss: '#b3261e', load: '#7a8894', slip: '#0b58a8', temp: '#c77800',
  curve: '#0b58a8', family: '#c3cdd6', grid: '#e0e6ea', axis: '#7a8894', text: '#55636f', plug: '#b3261e', cont: '#7a8894',
};
const FONT = '"Barlow Semi Condensed", "Barlow", "Segoe UI", sans-serif';
export const CHARTS = ['ts', 'compare', 'startup', 'speed', 'torque', 'power', 'slip', 'temp'];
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
      if (settled || r.t - startup.t0 > 100 || !r.motorOn) {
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

/** Axes. Scales can be warped: `xMap` maps a value to 0 … 1. */
function frame(g, w, h, { x0 = 0, x1 = 1, y0, y1, xLabel, yUnit, yTicks = 4, xTicks = 5, xVals, xMap, xFmt = (v) => fmt(v, 0), yDigits }) {
  const L = 42, R = 14, T = 26, B = 36;
  const pw = w - L - R, ph = h - T - B;
  const X = xMap ? (x) => L + xMap(x) * pw : (x) => L + ((x - x0) / (x1 - x0)) * pw;
  const Y = (y) => T + ph - ((y - y0) / (y1 - y0)) * ph;
  g.font = `12.5px ${FONT}`;
  g.lineWidth = 1;
  g.fillStyle = C.text;
  for (let i = 0; i <= yTicks; i++) {
    const v = y0 + ((y1 - y0) * i) / yTicks, y = Math.round(Y(v)) + 0.5;
    g.strokeStyle = C.grid;
    g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke();
    g.textAlign = 'right';
    g.fillText(fmt(v, yDigits ?? (Math.abs(y1 - y0) < 10 ? 1 : 0)), L - 6, y + 4);
  }
  const ticks = xVals || Array.from({ length: xTicks + 1 }, (_, i) => x0 + ((x1 - x0) * i) / xTicks);
  for (const v of ticks) {
    const x = Math.round(X(v)) + 0.5;
    g.strokeStyle = C.axis;
    g.beginPath(); g.moveTo(x, T + ph); g.lineTo(x, T + ph + 4); g.stroke();
    g.textAlign = 'center';
    g.fillText(xFmt(v), x, T + ph + 17);
  }
  g.strokeStyle = C.axis;
  g.beginPath(); g.moveTo(L, T + ph + 0.5); g.lineTo(L + pw, T + ph + 0.5); g.stroke();
  g.textAlign = 'left';
  g.fillText(yUnit, 2, 13);
  g.textAlign = 'right';
  if (xLabel) g.fillText(xLabel, L + pw, h - 4);
  return { X, Y, L, T, pw, ph };
}

function line(g, X, Y, xs, ys, color, width = 2, dash) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineJoin = 'round';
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

/** Text with a paper-coloured halo, so it stays readable on top of lines. */
function label(g, text, x, y, color, { align = 'left', size = 13, weight = 500 } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.strokeStyle = '#f8fafb';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

/** "T" with a small lowered N (rated torque), followed by a text. */
function labelN(g, rest, x, y, color, size = 13) {
  label(g, 'T', x, y, color, { size });
  const w = g.measureText('T').width;
  label(g, 'N', x + w, y + 3, color, { size: size - 3 });
  label(g, rest, x + w + g.measureText('N').width, y, color, { size });
}

function legend(g, items, w) {
  g.font = `500 13px ${FONT}`;
  let cx = w - 14;
  for (const [text, color, dashed] of [...items].reverse()) {
    const tw = g.measureText(text).width;
    cx -= tw;
    g.fillStyle = color; g.textAlign = 'left';
    g.fillText(text, cx, 13);
    cx -= 20;
    g.strokeStyle = color; g.lineWidth = 2; g.setLineDash(dashed ? [4, 3] : []);
    g.beginPath(); g.moveTo(cx, 9); g.lineTo(cx + 15, 9); g.stroke();
    g.setLineDash([]);
    cx -= 14;
  }
}

/** getState() → readout plus { type, loadPct, J2, fillSet, nSet }. */
export function createCharts(canvas, history, getState) {
  let current = 'ts';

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
    ymin = ymin < 0 && opts.y0 == null ? -niceMax(-ymin * 1.08) : 0;
    const { X, Y } = frame(g, w, h, { x0, x1, y0: ymin, y1: ymax, yUnit: unit, xLabel: `${t('time')} [s]` });
    for (const [v, color, text] of opts.refs || []) {
      line(g, X, Y, [x0, x1], [v, v], color, 1, [4, 4]);
      label(g, text, X(x0) + 4, Y(v) - 5, color);
    }
    g.save();
    g.beginPath(); g.rect(X(x0), 0, X(x1) - X(x0), h); g.clip();
    sers.forEach((s, i) => line(g, X, Y, ts, s, colors[i], 2, opts.dashed?.[i] ? [4, 3] : null));
    g.restore();
    if (labels.length > 1) legend(g, labels.map((l, i) => [l, colors[i], opts.dashed?.[i]]), w);
  }

  // Same orientation as the catalogue (p. 13/8): slip 100 % on the left, 0 % on the right. The axis is stretched
  // near 0 %, because the coupling normally works at about 2 %.
  const slipPos = (s) => 1 - Math.sqrt(Math.min(100, Math.max(0, s)) / 100);
  function torqueSlip(cv) {
    const { g, w, h } = setup(cv);
    if (w < 10) return;
    const s = getState();
    const n1 = s.n1 > 100 ? s.n1 : MODEL.n_N;
    const fills = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
    let ymax = 1.2 * TN;
    for (const f of [0.8, s.fillTotal]) ymax = Math.max(ymax, torqueAtSlip(MODEL.n_N, 1, f), torqueAtSlip(n1, 1, f));
    ymax = niceMax(ymax * 1.05);
    const { X, Y, L } = frame(g, w, h, {
      y0: 0, y1: ymax, yUnit: 'N·m', xLabel: `${t('p.slip')} [%]`, xMap: slipPos, xVals: [100, 50, 25, 10, 5, 2, 0],
    });
    const xs = [], N = 90;
    for (let i = 0; i <= N; i++) xs.push(100 * (1 - i / N) ** 2);
    const curve = (f) => xs.map((x) => torqueAtSlip(n1, x / 100, f));
    for (const f of fills) line(g, X, Y, xs, curve(f), C.family, 1);
    line(g, X, Y, [100, 0], [TN, TN], C.axis, 1, [2, 3]);
    const labelTN = () => labelN(g, ` ${fmt(TN, 0)} N·m`, X(38), Y(TN) - 5, C.text);
    const waiting = s.fillTotal - s.fill > 0.004;
    if (waiting) line(g, X, Y, xs, curve(s.fillTotal), C.curve, 1.5, [5, 4]);
    line(g, X, Y, xs, curve(s.fill), C.curve, 2.5);
    const yF = Y(torqueAtSlip(n1, 1, s.fill));
    label(g, `${fmt(s.fill * 100, 0)} %`, L + 5, yF - 6, C.curve, { weight: 600 });
    if (waiting) {
      const yT = Y(torqueAtSlip(n1, 1, s.fillTotal));
      if (yF - yT > 18) label(g, `${fmt(s.fillTotal * 100, 0)} %, ${t('allOil')}`, L + 5, yT - 6, C.curve);
    }
    labelTN();
    // trace of the last 10 s and the operating point
    const sl = history.series('slip'), tq = history.series('Tout');
    const k0 = Math.max(0, sl.length - 200);
    line(g, X, Y, sl.slice(k0), tq.slice(k0), '#7dbcb1', 2);
    if (s.n1 > 1) {
      const px = X(s.slip), py = Y(s.Tout);
      g.fillStyle = C.out;
      g.strokeStyle = '#f8fafb'; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill(); g.stroke();
      const left = px < L + 70;
      label(g, t('opPoint'), left ? px + 12 : px - 12, py + 18, C.out, { align: left ? 'left' : 'right', weight: 600 });
    }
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
    line(g, X, Y, pts.map((p) => p[0]), pts.map((p) => p[1]), C.in);
    line(g, X, Y, pts.map((p) => p[0]), pts.map((p) => p[2]), C.out);
    legend(g, [[t('in'), C.in], [t('out'), C.out]], w);
  }

  // Start-up of the three types under the current load; recalculated only when an input changes
  let cmpKey = '', cmp = null;
  function compareChart(cv) {
    const { g, w, h } = setup(cv);
    if (w < 10) return;
    const s = getState();
    const key = [s.loadPct, s.J2, s.fillSet, s.nSet].join('|');
    if (key !== cmpKey) { cmpKey = key; cmp = compareStartups({ loadPct: s.loadPct, J2: s.J2, fill: s.fillSet, nSet: s.nSet }); }
    let tmax = 5, ymax = 1.5;
    for (const id of TYPE_IDS) { tmax = Math.max(tmax, cmp[id].t.at(-1)); ymax = Math.max(ymax, ...cmp[id].tq); }
    tmax = niceMax(tmax); ymax = Math.ceil(ymax * 2.2) / 2;
    const { X, Y } = frame(g, w, h, { x0: 0, x1: tmax, y0: 0, y1: ymax, yTicks: ymax * 2, yUnit: '', yDigits: 1, xLabel: t('since') });
    line(g, X, Y, [0, tmax], [1, 1], C.axis, 1, [2, 3]);
    labelN(g, ' = 1', X(0) + 6, 13, C.text);
    const order = [...TYPE_IDS.filter((id) => id !== s.type), s.type];
    for (const id of order) {
      const c = cmp[id], on = id === s.type;
      line(g, X, Y, c.t, c.tq, on ? C.curve : C.axis, on ? 3 : 1.75);
    }
    for (const id of order) {
      const c = cmp[id], on = id === s.type;
      let i = 0;
      for (let j = 0; j < c.tq.length; j++) if (c.tq[j] > c.tq[i] + 1e-3) i = j;
      if (id === 'FAD') i = Math.min(c.t.length - 1, Math.round(i + (c.tEnd ?? 20) * 3)); // flat curve: label its middle
      label(g, c.tEnd == null ? `${id}, ${t('noStart')}` : `${id} ${fmt(c.tEnd, 0)} s`, X(c.t[i]), Y(c.tq[i]) - 8, on ? C.curve : C.text, { align: 'center', weight: on ? 600 : 500 });
    }
  }

  const drawers = {
    ts: torqueSlip,
    compare: compareChart,
    startup: startupChart,
    speed: (cv) => timeChart(cv, ['n1', 'n2'], [C.in, C.out], [t('in'), t('out')], 'rpm', { ymin: 100 }),
    torque: (cv) => timeChart(cv, ['Tin', 'Tout', 'Tload'], [C.in, C.out, C.load], [t('in'), t('out'), t('load2')], 'N·m', { dashed: [false, false, true], ymin: 50 }),
    slip: (cv) => timeChart(cv, ['slip'], [C.slip], [t('p.slip')], '%', { fixedMax: 5, y0: 0 }),
    power: (cv) => timeChart(cv, ['Pin', 'Pout', 'Ploss'], [C.in, C.out, C.loss], [t('in'), t('out'), t('loss')], 'kW', { ymin: 5 }),
    temp: (cv) => timeChart(cv, ['temp'], [C.temp], [t('p.temp')], '°C', { fixedMax: 150, y0: 0, refs: [[MODEL.plugTemp, C.plug, t('plug')], [85, C.cont, t('cont')]] }),
  };
  function draw() {
    if (canvas.offsetParent !== null) drawers[current](canvas);
  }
  /** Explanation under the chart. */
  function note() {
    if (current === 'ts') return t(COUPLING_TYPES[getState().type].sim.delayShare ? 'cn.tsDelay' : 'cn.ts');
    if (current === 'compare') return t('cn.compare');
    if (current === 'startup') return t('cn.startup');
    return '';
  }
  return { draw, note, set: (id) => { if (drawers[id]) current = id; }, get current() { return current; } };
}
