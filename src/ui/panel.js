import { t, tFor, fmt, getLang, setLang, onLang, applyDom } from './i18n.js';
import { componentsFor, componentMapFor } from '../model/components.js';
import { MODES } from '../views/viewController.js';
import { DOCUMENTED, MODEL, SOURCES, TN, COUPLING_TYPES, TYPE_IDS } from '../data/fludexData.js';
import { CHARTS } from './charts.js';

const $ = (sel, root = document) => root.querySelector(sel);
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const sub = (s) => s.replace(/([TP])_N/g, '$1<sub>N</sub>');
const tagChip = (k) => `<span class="tag tag-${k}" title="${t(`tag.${k}`)}">${k}</span>`;

/**
 * Everything around the 3D view: view modes (top), type plate and part information (on the 3D area), chart and value
 * table (right), operation (bottom), and a drawer with the settings that are needed now and then.
 */
export function createUI(ctx) {
  const { physics, view, flow, scenarios, history, stage, charts } = ctx;
  const P = physics.st;
  const ui = { aoOn: true, animScale: 0.02 };
  const panel = $('#panel');
  const hasDelay = () => COUPLING_TYPES[P.type].sim.delayShare > 0;

  // ───────────── view modes ─────────────
  const modebar = $('#modebar');
  for (const m of MODES) {
    const b = h(`<button data-mode="${m}" data-i18n="mode.${m}"></button>`);
    b.addEventListener('click', () => { ctx.stopPresentation?.(); view.setMode(m); syncModes(); });
    modebar.appendChild(b);
  }
  function syncModes() {
    modebar.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.mode === view.st.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    syncFlowCtl();
  }

  // ───────────── type plate ─────────────
  const plate = $('#typePlate');
  plate.innerHTML = `<div class="tp-tabs" role="group" data-i18n-label="type">${TYPE_IDS.map((id) => `<button data-type="${id}"><b>${id}</b>${COUPLING_TYPES[id].size}</button>`).join('')}</div>
    <div class="tp-text"><dl>${['drive', 'oil', 'start'].map((k) => `<dt data-i18n="ty.${k}"></dt><dd id="tp_${k}"></dd>`).join('')}</dl></div>`;
  plate.addEventListener('click', (e) => { const b = e.target.closest('[data-type]'); if (b && b.dataset.type !== P.type) ctx.setType(b.dataset.type); });
  function renderType() {
    plate.querySelectorAll('[data-type]').forEach((b) => { const on = b.dataset.type === P.type; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#tp_drive').textContent = t(`ty.${P.type}.drive`);
    $('#tp_oil').textContent = t(`ty.${P.type}.oil`);
    $('#tp_start').innerHTML = sub(t('ty.startV', { f: fmt(Number(COUPLING_TYPES[P.type].startFactor), 1) }));
    $('#tcSub').textContent = `${P.type} ${COUPLING_TYPES[P.type].size}, N-EUPEX D`;
    $('#mDelay').hidden = !hasDelay();
    renderCompList(); renderData(); renderCmd(); renderScenDesc(true); renderChartNote();
  }
  ui.renderType = renderType;

  // ───────────── operation strip ─────────────
  $('#strip').innerHTML = `
  <div class="ctl-run">
    <div class="status-row"><span class="status-dot" id="stDot"></span><span id="stText"></span><button class="link" id="bReset" data-i18n="reset"></button></div>
    <div class="btn-row">
      <button class="btn go" id="bStart" data-i18n="start"></button>
      <button class="btn warn" id="bRefill" data-i18n="refill" hidden></button>
      <button class="btn" id="bStop" data-i18n="stop"></button>
      <button class="btn estop" id="bEstop" data-i18n="estop"></button>
    </div>
  </div>
  <div class="ctl-scen">
    <div class="scen" id="scen"></div>
    <p class="scen-desc" id="scenDesc"></p>
  </div>
  <div class="ctl-main">
    <div class="sl"><label for="rN" data-i18n="nIn"></label><input type="range" id="rN" min="0" max="3000" step="10"><output id="oN"></output></div>
    <div class="sl"><label for="rL" data-i18n="load"></label><input type="range" id="rL" min="0" max="250" step="1"><output id="oL"></output></div>
    <div class="sl"><label for="rF" data-i18n="fill"></label><input type="range" id="rF" min="30" max="85" step="1"><output id="oF"></output></div>
  </div>`;

  // ───────────── drawer ─────────────
  panel.innerHTML = `
  <div class="drawer-head"><h2 data-i18n="settings"></h2><button class="btn" id="bClosePanel" data-i18n="close"></button></div>
  <div class="ctl"><label for="rJ"><span data-i18n="inertia"></span> <output id="oJ"></output></label><input type="range" id="rJ" min="2" max="150" step="1"></div>
  <div class="ctl"><div class="lab" data-i18n="dir"></div>
    <div class="seg wide" id="dirSeg"><button data-dir="1" data-i18n="cw"></button><button data-dir="-1" data-i18n="ccw"></button></div>
    <small class="muted" data-i18n="dirHint"></small></div>
  <p class="muted small ctl" data-i18n="fillNote"></p>
  <details class="sec" open>
    <summary data-i18n="sec.vis"></summary>
    <div class="ctl"><label for="rA"><span data-i18n="animSpeed"></span> <output id="oA"></output></label><input type="range" id="rA" min="0" max="100" step="1"></div>
    <div class="ctl"><label for="rT"><span data-i18n="housingT"></span> <output id="oT"></output></label><input type="range" id="rT" min="0" max="92" step="1"></div>
    <div class="ctl"><div class="lab" data-i18n="oilStyle"></div>
      <div class="seg wide" id="oilSeg"><button data-oil="amber" data-i18n="amber"></button><button data-oil="velocity" data-i18n="velocity"></button></div></div>
    <label class="tog"><input type="checkbox" id="cLabels"><span data-i18n="labels"></span></label>
    <label class="tog"><input type="checkbox" id="cFlow" checked><span data-i18n="oilFlow"></span></label>
    <label class="tog"><input type="checkbox" id="cStream"><span data-i18n="streamlines"></span></label>
    <label class="tog"><input type="checkbox" id="cRotate"><span data-i18n="autoRotate"></span></label>
    <label class="tog"><input type="checkbox" id="cAO" checked><span data-i18n="quality"></span></label>
  </details>
  <details class="sec"><summary data-i18n="sec.components"></summary><div class="comp-list" id="compList"></div></details>
  <details class="sec"><summary data-i18n="sec.data"></summary><div class="data-block" id="dataBlock"></div></details>
  <details class="sec">
    <summary data-i18n="sec.export"></summary>
    <p class="muted small ctl" data-i18n="exportIntro"></p>
    <div class="ctl"><div class="lab" data-i18n="preset"></div>
      <div class="seg wide" id="exPreset"><button data-p="fhd">1920×1080</button><button data-p="4k">3840×2160</button><button data-p="portrait">1080×1920</button></div></div>
    <div class="ctl"><div class="lab" data-i18n="fps"></div>
      <div class="seg wide" id="exFps"><button data-f="30">30 fps</button><button data-f="60">60 fps</button></div></div>
    <div class="ctl"><label for="rD"><span data-i18n="duration"></span> <output id="oD"></output></label><input type="range" id="rD" min="30" max="120" step="1" value="82"></div>
    <label class="tog"><input type="checkbox" id="cUI"><span data-i18n="withUI"></span></label>
    <pre class="cmd" id="exCmd"></pre>
    <button class="btn" id="bCopy" data-i18n="copy"></button>
  </details>`;
  ui.setDrawer = (open) => {
    if (panel.hidden === !open) return;
    panel.hidden = !open;
    $('#btnPanel').setAttribute('aria-expanded', open);
    (open ? $('#bClosePanel') : $('#btnPanel')).focus({ preventScroll: true });
  };
  Object.defineProperty(ui, 'drawerOpen', { get: () => !panel.hidden });
  $('#btnPanel').addEventListener('click', () => ui.setDrawer(panel.hidden));
  $('#bClosePanel').addEventListener('click', () => ui.setDrawer(false));

  // ───────────── operation controls ─────────────
  const rN = $('#rN'), rL = $('#rL'), rJ = $('#rJ'), rF = $('#rF');
  const syncSliders = () => {
    rN.value = P.nSet; rL.value = P.loadPct; rJ.value = P.J2; rF.value = Math.round(P.fillSet * 100);
    $('#oN').textContent = `${fmt(P.nSet)} rpm`;
    $('#oL').textContent = `${fmt((P.loadPct / 100) * TN)} N·m`;
    $('#oJ').textContent = `${fmt(P.J2)} kg·m²`;
    $('#oF').textContent = `${fmt(P.fillSet * 100)} %`;
    $('#dirSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.dir) === P.dir));
  };
  rN.addEventListener('input', () => { P.nSet = Number(rN.value); scenarios.clear(); syncSliders(); });
  rL.addEventListener('input', () => { P.loadPct = Number(rL.value); P.blocked = false; scenarios.clear(); syncSliders(); });
  rJ.addEventListener('input', () => { P.J2 = Number(rJ.value); syncSliders(); });
  rF.addEventListener('input', () => { P.fillSet = Number(rF.value) / 100; syncSliders(); });
  $('#dirSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (physics.readout().n1 > 5 || physics.readout().n2 > 5) { flash($('#dirSeg')); return; }
    P.dir = Number(b.dataset.dir);
    syncSliders();
  });
  $('#bStart').addEventListener('click', () => {
    ctx.stopPresentation?.();
    scenarios.clear();
    P.blocked = false;
    if (physics.start()) ctx.onStart?.();
  });
  $('#bStop').addEventListener('click', () => { scenarios.clear(); physics.stop(); });
  $('#bEstop').addEventListener('click', () => { scenarios.clear(); physics.emergencyStop(); });
  $('#bReset').addEventListener('click', () => { scenarios.run('A'); history.clear(); flow.resetSpray(); syncSliders(); });
  $('#bRefill').addEventListener('click', () => { scenarios.clear(); physics.reset(); flow.resetSpray(); syncSliders(); });

  // ───────────── scenarios ─────────────
  const scen = $('#scen');
  for (const id of 'ABCDEFG') {
    const b = h(`<button class="scen-btn" data-s="${id}"><b>${id}</b><span data-i18n="sc.${id}"></span></button>`);
    b.addEventListener('click', () => {
      ctx.stopPresentation?.();
      history.clear();
      flow.resetSpray();
      scenarios.run(id);
      if ('BEFG'.includes(id) && (view.st.mode === 'external' || view.st.mode === 'exploded')) view.setMode('cutaway');
      syncModes();
      syncSliders();
      renderScenDesc();
    });
    scen.appendChild(b);
  }
  let scenKey = '';
  function renderScenDesc(force) {
    const id = scenarios.active, key = `${id}|${P.thermalScale}`;
    if (key === scenKey && !force) return;
    scenKey = key;
    scen.querySelectorAll('button').forEach((b) => { const on = b.dataset.s === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#scenDesc').textContent = id ? (hasDelay() ? tFor(`scd.${id}`, 'delay') : t(`scd.${id}`)) : '';
  }

  // ───────────── visualization controls ─────────────
  const rA = $('#rA');
  const animFromSlider = (v) => 0.002 * Math.pow(50, v / 100); // 1/500 … 1/10 of real speed
  const sliderFromAnim = (a) => (100 * Math.log(a / 0.002)) / Math.log(50);
  rA.value = sliderFromAnim(ui.animScale);
  const syncAnim = () => {
    const inv = Math.round(1 / ui.animScale);
    $('#oA').textContent = `1 : ${fmt(inv)}`;
  };
  rA.addEventListener('input', () => { ui.animScale = animFromSlider(Number(rA.value)); syncAnim(); });
  const rT = $('#rT');
  rT.value = 0;
  rT.addEventListener('input', () => { view.setUserOpacity(1 - Number(rT.value) / 100); $('#oT').textContent = `${rT.value} %`; });
  $('#oT').textContent = '0 %';
  $('#oilSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { flow.state.mode = b.dataset.oil; syncFlowCtl(); } });
  $('#cFlow').addEventListener('change', (e) => { flow.state.showParticles = e.target.checked; });
  $('#cStream').addEventListener('change', (e) => { flow.state.showStreamlines = e.target.checked; flow.state.showArrows = e.target.checked; });
  $('#cLabels').addEventListener('change', (e) => view.setLabels(e.target.checked));
  $('#cRotate').addEventListener('change', (e) => { stage.controls.autoRotate = e.target.checked; });
  $('#cAO').addEventListener('change', (e) => { ui.aoOn = e.target.checked; stage.setQuality({ ao: ui.aoOn, dof: false }); });
  function syncFlowCtl() {
    $('#oilSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.oil === flow.state.mode));
    $('#cStream').checked = flow.state.showStreamlines;
    $('#cLabels').checked = view.st.labels;
  }

  // ───────────── component list + info card ─────────────
  const compList = $('#compList');
  function renderCompList() {
    const L = getLang();
    compList.innerHTML = '';
    for (const c of componentsFor(P.type)) {
      const b = h(`<button class="comp"><span class="item">${c.item === '—' ? '' : c.item.replace('Part ', '')}</span><span>${c.name[L]}</span></button>`);
      b.addEventListener('click', () => select(c.id));
      compList.appendChild(b);
    }
  }
  const card = $('#infoCard');
  function select(id) {
    view.highlight(id);
    ui.selected = id;
    renderInfo();
  }
  function renderInfo() {
    const c = ui.selected && componentMapFor(P.type)[ui.selected], L = getLang();
    if (!c) { card.hidden = true; return; }
    const housingDriven = COUPLING_TYPES[P.type].outer === 'pump';
    const rotor = { pump: t('rotorP'), turbine: t('rotorT'), mixed: t(housingDriven ? 'rotorMH' : 'rotorM'), static: t('rotorS') }[c.rotor];
    card.innerHTML = `
      <button class="x" aria-label="${t('close')}">×</button>
      <h3>${/^\d/.test(c.item) ? `${c.item} ` : ''}${c.name[L]}</h3>
      <p class="ic-rotor ${c.rotor}">${rotor}</p>
      <p>${sub(c.fn[L])}</p>
      <p class="mat">${c.mat[L]} ${tagChip(c.tag)}</p>`;
    card.hidden = false;
    card.querySelector('.x').addEventListener('click', () => select(null));
  }
  view.onPick = (id) => select(id);

  // ───────────── data block ─────────────
  const DATA_LABELS = {
    size: ['Size', 'Baugröße'], nKmax: ['Max. speed', 'Max. Drehzahl'], DA: ['ØDA'], LG: ['LG'], L1: ['L1'], NL1: ['NL1'], L2: ['L2'], NL2: ['NL2'], D1max: ['ØD1 max'], D2max: ['ØD2 max'],
    D3: ['N-EUPEX ØD3'], S: ['S'], A: ['A'], mass: ['Mass', 'Masse'], JA: ['J housing', 'J Gehäuse'], JI: ['J inner wheel', 'J Innenrad'], oilFill: ['Oil', 'Öl'],
    PN: ['Rated power', 'Nennleistung'], motorFrame: ['Motor'], motorPower: ['Motor power', 'Motorleistung'], boreD1: ['ØD1'],
    slipNominal: ['Rated slip', 'Nennschlupf'], slipRange: ['Slip range', 'Schlupfbereich'], fluid: ['Oil type', 'Ölsorte'], fillChartRange: ['Filling curves', 'Füllkennlinien'],
    plugStandard: ['Fusible plug', 'Schmelzsicherung'], plugOptions: ['Plug options', 'Sicherung, Optionen'], balancing: ['Balancing', 'Wuchtgüte'], ambient: ['Ambient', 'Umgebung'],
    startFactors: ['Starting factors', 'Anfahrfaktoren'], delayChamber: ['Delay chamber', 'Verzögerungskammer'], vibration: ['Vibration', 'Schwingungen'],
  };
  function renderData() {
    const de = getLang() === 'de', ty = COUPLING_TYPES[P.type];
    const name = (k) => { const l = DATA_LABELS[k] || [k]; return de ? l[1] || l[0] : l[0]; };
    const num = (v) => (de && typeof v === 'number' ? String(v).replace('.', ',') : v);
    const row = ([k, d]) => `<tr><td>${name(k)}</td><td>${num(d.v)} ${d.unit || ''}</td><td>${tagChip(d.tag)} ${d.ref}</td></tr>`;
    const share = ty.sim.delayShare ? `<tr><td>${name('delayChamber')}</td><td>${fmt(ty.sim.delayShare * 100, 0)} % ${de ? 'der Füllung, Rücklauf' : 'of the filling, return'} τ = ${ty.sim.delayTime} s</td><td>${tagChip('A')}</td></tr>` : '';
    $('#dataBlock').innerHTML = `
      <p class="muted small">${t('tagHelp')}</p>
      <table class="dt"><tbody>${Object.entries(ty.data).map(row).join('')}${Object.entries(DOCUMENTED).map(row).join('')}
        <tr><td>T<sub>N</sub></td><td>${fmt(TN, 0)} N·m</td><td>${tagChip('C')} 45 kW, ${MODEL.n_N} rpm</td></tr>
        <tr><td>${de ? 'Kennlinie' : 'Characteristic'}</td><td>T = K · FG<sup>4.5</sup> · ω² · (1 − e<sup>−s/s₀</sup>)</td><td>${tagChip('A')}</td></tr>
        <tr><td>${de ? 'Erwärmung' : 'Heating'}</td><td>C · dϑ/dt = P<sub>V</sub> − hA(n) · Δϑ</td><td>${tagChip('A')}</td></tr>${share}
      </tbody></table>
      <p class="small"><b>${t('calcRel')}:</b> s = 100 · (n₁ − n₂) / n₁, P = T · n / 9550, P<sub>V</sub> = P₁ − P₂, η = 100 · P₂ / P₁</p>
      <p class="muted small">${t('srcCat')}: ${SOURCES.catalogue}<br>${t('srcProd')}: ${SOURCES.productPage}</p>`;
  }

  // ───────────── export command builder ─────────────
  const ex = { preset: 'fhd', fps: 30, dur: 82, ui: false };
  function renderCmd() {
    $('#exPreset').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === ex.preset));
    $('#exFps').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.f) === ex.fps));
    $('#oD').textContent = `${ex.dur} s`;
    $('#exCmd').textContent = `npm run export:video -- --preset ${ex.preset} --fps ${ex.fps} --duration ${ex.dur}${ex.ui ? ' --ui' : ''} --lang ${getLang()}${P.type === 'FAD' ? '' : ` --type ${P.type}`}`;
  }
  $('#exPreset').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ex.preset = b.dataset.p; renderCmd(); } });
  $('#exFps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ex.fps = Number(b.dataset.f); renderCmd(); } });
  $('#rD').addEventListener('input', (e) => { ex.dur = Number(e.target.value); renderCmd(); });
  $('#cUI').addEventListener('change', (e) => { ex.ui = e.target.checked; renderCmd(); });
  $('#bCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#exCmd').textContent); $('#bCopy').textContent = t('copied'); setTimeout(() => applyDom(panel), 1200); } catch { /* clipboard unavailable */ }
  });

  // ───────────── chart choice ─────────────
  const chartSel = $('#chartSel');
  chartSel.innerHTML = CHARTS.map((id) => `<option value="${id}" data-i18n="ch.${id}"></option>`).join('');
  function renderChartNote() { const n = charts.note(), el = $('#chartNote'); if (el.textContent !== n) el.textContent = n; }
  ui.setChart = (id) => { charts.set(id); chartSel.value = charts.current; renderChartNote(); charts.draw(); };
  chartSel.addEventListener('change', () => ui.setChart(chartSel.value));

  // ───────────── values ─────────────
  const cell = (id, c) => `<td class="${c}" id="h_${id}">—</td>`;
  $('#hud').innerHTML = `
    <table class="vals"><thead><tr><td></td><th scope="col" class="i" data-i18n="in"></th><th scope="col" class="o" data-i18n="out"></th><th scope="col" class="l" data-i18n="loss"></th></tr></thead><tbody>
      <tr><th scope="row"><span data-i18n="p.n1"></span> rpm</th>${cell('n1', 'i')}${cell('n2', 'o')}${cell('dn', 'l')}</tr>
      <tr><th scope="row"><span data-i18n="p.Tin"></span> N·m</th>${cell('Tin', 'i')}${cell('Tout', 'o')}${cell('dT', 'l')}</tr>
      <tr><th scope="row"><span data-i18n="p.Pin"></span> kW</th>${cell('Pin', 'i')}${cell('Pout', 'o')}${cell('Ploss', 'l')}</tr>
    </tbody></table>
    <div class="pair"><span><span data-i18n="p.slip"></span><b id="h_slip">—</b></span><span><span data-i18n="p.eff"></span><b id="h_eff">—</b></span></div>
    <div class="meter"><div class="meter-head"><span><span data-i18n="p.temp"></span> <b id="h_temp">—</b></span><span class="state" id="tState"></span></div>
      <div class="bar"><div id="tFill"></div><span style="left:${(85 / 160) * 100}%"></span><span class="lim" style="left:${(140 / 160) * 100}%"></span></div>
      <div class="ticks"><span style="left:${(85 / 160) * 100}%">85 °C</span><span style="left:${(140 / 160) * 100}%">140 °C</span></div></div>
    <div class="meter"><div class="meter-head"><span><span data-i18n="p.fill"></span> <b id="h_fill">—</b></span><span id="mDelay"><span data-i18n="delayOil"></span> <b id="h_delay">—</b></span></div>
      <div class="bar"><div id="fWork"></div><div id="fWait" class="wait"></div></div></div>
    <div class="warn-t" id="thermalTxt"></div>`;
  const hv = Object.fromEntries(['n1', 'n2', 'dn', 'Tin', 'Tout', 'dT', 'Pin', 'Pout', 'Ploss', 'slip', 'eff', 'temp', 'fill', 'delay'].map((k) => [k, $(`#h_${k}`)]));

  // ───────────── alerts / status ─────────────
  const alerts = $('#alerts');
  let lastAlertKey = '';
  function status(r) {
    if (r.estop) return ['estop', 'st.estop'];
    if (r.plugMelted) return ['plug', 'st.plug'];
    if (r.tripped) return ['trip', 'st.trip'];
    // a loaded output also stands still for a moment in a normal soft start
    if (r.motorOn && r.n1 > 300 && r.n2 < 15 && (r.blocked || r.stallTime > 4)) return ['stall', 'st.stall'];
    if (r.motorOn && r.n1 > 50 && (r.n1 < 0.97 * P.nSet || r.slip > 25)) return ['start', 'st.starting'];
    if (r.motorOn) return ['run', 'st.running'];
    if (r.n1 > 2 || r.n2 > 2) return ['coast', 'st.stopping'];
    return ['idle', 'st.standstill'];
  }
  function thermalState(r) {
    if (r.plugMelted) return ['released', 'th.released'];
    if (r.temp >= 125) return ['crit', 'th.crit'];
    if (r.temp >= MODEL.warnTemp) return ['high', 'th.high'];
    if (r.temp >= 85) return ['elev', 'th.elev'];
    return ['normal', 'th.normal'];
  }

  // ───────────── fusible plug inset ─────────────
  const inset = $('#plugInset');
  const Y140 = 84 - (140 / 160) * 66;
  inset.innerHTML = `
    <div class="pi-head" data-i18n="plugTitle"></div>
    <svg viewBox="0 0 220 150" class="pi-svg" aria-hidden="true">
      <rect x="0" y="96" width="220" height="42" fill="#0b58a8"/>
      <rect x="0" y="138" width="220" height="12" fill="#e08e12"/>
      <text x="8" y="121" fill="#fff" font-size="12" data-i18n="wall"></text>
      <path d="M84 72h52v66H84z M92 60h36v12H92z" fill="#c8a052" stroke="#6b5020"/>
      <rect id="piCore" x="103" y="58" width="14" height="80" fill="#e6eaed" stroke="#7a8894"/>
      <g id="piJet" opacity="0" fill="none" stroke="#e08e12" stroke-linecap="round">
        <path d="M110 58C108 40 100 25 86 8" stroke-width="6"/><path d="M110 58C114 38 124 22 140 6" stroke-width="4"/>
      </g>
      <rect x="152" y="14" width="8" height="72" fill="#e9edf0" stroke="#7a8894"/>
      <rect id="piTh" x="153" y="80" width="6" height="2" fill="#e08e12"/>
      <line x1="146" x2="166" y1="${Y140}" y2="${Y140}" stroke="#b3261e" stroke-width="2"/>
      <text x="169" y="${Y140 + 4}" fill="#b3261e" font-size="12">140 °C</text>
      <text id="piTemp" x="169" y="80" fill="#1b2732" font-size="13" font-weight="600">25 °C</text>
    </svg>
    <div class="pi-state" id="piState"></div>
    <div class="muted" data-i18n="plugHint"></div>`;

  // ───────────── captions / title / timeline ─────────────
  ui.caption = (key) => {
    const el = $('#caption');
    ui.captionKey = key;
    const tx = key ? ctx.captionText(key) : null;
    if (!tx) { el.hidden = true; return; }
    el.querySelector('.cap-1').textContent = tx[0];
    el.querySelector('.cap-2').textContent = tx[1];
    el.hidden = false;
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  };
  ui.titleCard = (on) => { $('#titleCard').hidden = !on; };
  ui.timeline = (f) => { $('#timeline').firstElementChild.style.width = `${(f * 100).toFixed(2)}%`; };
  ui.aoEnabled = () => ui.aoOn;

  // ───────────── flow legend ─────────────
  const legend = $('#flowLegend');
  function renderLegend() {
    legend.innerHTML = `<div>${t('legendV')}</div><div class="fl-ramp"></div><div class="fl-ends"><span>${t('vLow')}</span><span>${t('vHigh')}</span></div><div class="fl-note">${t('cfdNote')}</div>`;
  }

  // ───────────── language ─────────────
  $('#langSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLang(b.dataset.lang); });
  onLang(() => {
    applyDom();
    $('#langSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
    renderType(); renderInfo(); renderLegend(); syncSliders(); syncAnim();
    view.refreshLabelText();
    if (ui.captionKey) ui.caption(ui.captionKey);
    $('#btnPresent').textContent = t(ctx.presenting?.() ? 'stopPresent' : 'present');
  });

  $('#btnFull').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen()?.catch?.(() => {});
    else document.documentElement.requestFullscreen?.()?.catch?.(() => {});
  });

  function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

  // ───────────── per-frame UI update (throttled by caller) ─────────────
  const pos = (v) => (Math.abs(v) < 0.5 ? 0 : v); // no "-0"
  function update(r) {
    hv.n1.textContent = fmt(r.n1, 0);
    hv.n2.textContent = fmt(r.n2, 0);
    hv.dn.textContent = fmt(pos(Math.round(r.n1) - Math.round(r.n2)), 0);
    hv.Tin.textContent = fmt(pos(r.Tin), 0);
    hv.Tout.textContent = fmt(pos(r.Tout), 0);
    hv.dT.textContent = fmt(pos(Math.round(r.Tin) - Math.round(r.Tout)), 0);
    hv.Pin.textContent = fmt(r.Pin, 1);
    hv.Pout.textContent = fmt(r.Pout, 1);
    hv.Ploss.textContent = fmt(r.Ploss, 1);
    hv.slip.textContent = r.n1 > 1 ? `${fmt(r.slip, 1)} %` : '—';
    hv.eff.textContent = r.eff == null ? '—' : `${fmt(Math.max(0, r.eff), 1)} %`;
    hv.temp.textContent = `${fmt(r.temp, 0)} °C`;
    const [ts, tk] = thermalState(r);
    $('#tFill').style.width = `${Math.min(100, (r.temp / 160) * 100)}%`;
    $('#tFill').className = ts;
    $('#tState').textContent = t(tk);
    $('#tState').className = `state ${ts}`;
    hv.fill.textContent = `${fmt(r.fill * 100, 0)} %`;
    hv.delay.textContent = `${fmt(r.fillDelay * 100, 0)} %`;
    $('#fWork').style.width = `${r.fill * 100}%`;
    $('#fWait').style.width = `${r.fillDelay * 100}%`;
    $('#thermalTxt').textContent = P.thermalScale > 1 ? t('thermalFast', { k: P.thermalScale }) : '';
    const [sk, stxt] = status(r);
    $('#stDot').className = `status-dot ${sk}`;
    $('#stText').textContent = t(stxt);
    $('#bRefill').hidden = !r.plugMelted;
    $('#bStart').hidden = r.plugMelted;
    $('#bStart').disabled = r.motorOn;
    $('#bStop').disabled = !r.motorOn;
    document.body.dataset.status = sk;

    // alerts
    let key = '';
    if (r.estop) key = 'alertEstop';
    else if (r.plugMelted) key = 'alertPlug';
    else if (r.tripped) key = 'alertTrip';
    else if (sk === 'stall') key = 'alertStall';
    else if (r.temp >= MODEL.warnTemp) key = 'alertHot';
    // Cache by warning type and language, so a language switch redraws the banner too.
    const alertCacheKey = `${key}|${getLang()}`;
    if (alertCacheKey !== lastAlertKey) {
      lastAlertKey = alertCacheKey;
      alerts.innerHTML = key ? `<div class="alert ${key}">${t(key)}</div>` : '';
    }
    // plug inset (visible when hot or released, or scenario G)
    const showInset = r.plugMelted || r.temp > 95 || scenarios.active === 'G';
    inset.hidden = !showInset;
    if (showInset) {
      const hgt = (Math.min(160, r.temp) / 160) * 66;
      const th = $('#piTh');
      th.setAttribute('y', 85 - hgt); th.setAttribute('height', Math.max(2, hgt));
      $('#piTemp').textContent = `${fmt(r.temp, 0)} °C`;
      // stay clear of the fixed 140 °C mark
      const yT = 88 - hgt;
      $('#piTemp').setAttribute('y', r.temp >= 140 ? Y140 - 9 : Math.max(Y140 + 18, yT));
      $('#piCore').setAttribute('fill', r.plugMelted ? '#e08e12' : r.temp > 120 ? '#f3c7a0' : '#e6eaed');
      $('#piJet').setAttribute('opacity', r.plugMelted && r.fill > 0.02 ? 1 : 0);
      $('#piState').textContent = r.plugMelted ? t('plugMelt') : t('plugOk');
      $('#piState').className = `pi-state ${r.plugMelted ? 'melt' : ''}`;
    }
    legend.hidden = !(flow.state.mode === 'velocity' && flow.state.showParticles && (view.st.cut > 0.5 || view.st.opacity < 0.5));
    renderScenDesc();
    renderChartNote();
    syncModes();
  }

  setLang(getLang());
  ui.setChart('ts');

  return Object.assign(ui, { update, select, syncModes, syncSliders });
}
