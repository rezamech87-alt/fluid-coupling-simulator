import { t, fmt, getLang, setLang, onLang, applyDom } from './i18n.js';
import { COMPONENTS, COMPONENT_MAP } from '../model/components.js';
import { MODES } from '../views/viewController.js';
import { FAD395, DOCUMENTED, MODEL, SOURCES, TN } from '../data/fludexData.js';

const $ = (sel, root = document) => root.querySelector(sel);
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const tagChip = (k) => `<span class="tag tag-${k}" title="${t(`tag.${k}`)}">${k}</span>`;

/**
 * Control panel (right), live HUD (top-left), flow legend, alerts, component info card,
 * fusible-plug inset, captions and export command builder.
 */
export function createUI(ctx) {
  const { physics, view, flow, scenarios, history, stage } = ctx;
  const P = physics.st;
  const ui = { aoOn: true, animScale: 0.02, dashOpen: true };
  const panel = $('#panel');

  // ───────────── mode bar ─────────────
  const modebar = $('#modebar');
  for (const m of MODES) {
    const b = h(`<button data-mode="${m}"><span data-i18n="mode.${m}"></span></button>`);
    b.addEventListener('click', () => { ctx.stopPresentation?.(); view.setMode(m); syncModes(); });
    modebar.appendChild(b);
  }
  function syncModes() { modebar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.mode === view.st.mode)); syncFlowCtl(); }

  // ───────────── panel sections ─────────────
  panel.innerHTML = `
  <details class="sec" open>
    <summary data-i18n="sec.operation"></summary>
    <div class="status-row"><span class="status-dot" id="stDot"></span><span id="stText"></span></div>
    <div class="btn-row">
      <button class="btn go" id="bStart" data-i18n="start"></button>
      <button class="btn" id="bStop" data-i18n="stop"></button>
    </div>
    <button class="btn estop" id="bEstop"><span class="estop-ico"></span><span data-i18n="estop"></span></button>
    <div class="btn-row">
      <button class="btn ghost small" id="bReset" data-i18n="reset"></button>
      <button class="btn warn small" id="bRefill" data-i18n="refill" hidden></button>
    </div>
    <div class="ctl">
      <label data-i18n="dir"></label>
      <div class="seg wide" id="dirSeg"><button data-dir="1" data-i18n="cw"></button><button data-dir="-1" data-i18n="ccw"></button></div>
      <small class="muted" data-i18n="dirHint"></small>
    </div>
    <div class="ctl"><label><span data-i18n="nIn"></span> <output id="oN"></output></label>
      <input type="range" id="rN" min="0" max="3000" step="10"><div class="scale"><span>0</span><span>1500</span><span>3000 rpm</span></div></div>
    <div class="ctl"><label><span data-i18n="load"></span> <output id="oL"></output></label>
      <input type="range" id="rL" min="0" max="250" step="1"></div>
    <div class="ctl"><label><span data-i18n="inertia"></span> <output id="oJ"></output></label>
      <input type="range" id="rJ" min="2" max="150" step="1"></div>
    <div class="ctl"><label><span data-i18n="fill"></span> <output id="oF"></output></label>
      <input type="range" id="rF" min="30" max="85" step="1"><small class="muted" data-i18n="fillNote"></small></div>
  </details>

  <details class="sec" open>
    <summary data-i18n="sec.scenarios"></summary>
    <div class="scen" id="scen"></div>
    <p class="scen-desc" id="scenDesc"></p>
  </details>

  <details class="sec" open>
    <summary data-i18n="sec.vis"></summary>
    <div class="ctl"><label><span data-i18n="animSpeed"></span> <output id="oA"></output></label>
      <input type="range" id="rA" min="0" max="100" step="1"></div>
    <div class="ctl"><label><span data-i18n="housingT"></span> <output id="oT"></output></label>
      <input type="range" id="rT" min="0" max="92" step="1"></div>
    <div class="ctl"><label data-i18n="oilStyle"></label>
      <div class="seg wide" id="oilSeg"><button data-oil="amber" data-i18n="amber"></button><button data-oil="velocity" data-i18n="velocity"></button></div></div>
    <label class="tog"><input type="checkbox" id="cFlow" checked><span data-i18n="oilFlow"></span></label>
    <label class="tog"><input type="checkbox" id="cStream"><span data-i18n="streamlines"></span></label>
    <label class="tog"><input type="checkbox" id="cLabels"><span data-i18n="labels"></span></label>
    <label class="tog"><input type="checkbox" id="cRotate"><span data-i18n="autoRotate"></span></label>
    <label class="tog"><input type="checkbox" id="cAO" checked><span data-i18n="quality"></span></label>
  </details>

  <details class="sec">
    <summary data-i18n="sec.components"></summary>
    <div class="comp-list" id="compList"></div>
  </details>

  <details class="sec">
    <summary data-i18n="sec.data"></summary>
    <div class="data-block" id="dataBlock"></div>
  </details>

  <details class="sec">
    <summary data-i18n="sec.export"></summary>
    <p class="muted small" data-i18n="exportIntro"></p>
    <div class="ctl"><label data-i18n="preset"></label>
      <div class="seg wide" id="exPreset"><button data-p="fhd">1920×1080</button><button data-p="4k">3840×2160</button><button data-p="portrait">1080×1920</button></div></div>
    <div class="ctl"><label data-i18n="fps"></label>
      <div class="seg wide" id="exFps"><button data-f="30">30 fps</button><button data-f="60">60 fps</button></div></div>
    <div class="ctl"><label><span data-i18n="duration"></span> <output id="oD"></output></label>
      <input type="range" id="rD" min="30" max="120" step="1" value="82"></div>
    <label class="tog"><input type="checkbox" id="cUI"><span data-i18n="withUI"></span></label>
    <pre class="cmd" id="exCmd"></pre>
    <button class="btn ghost small" id="bCopy" data-i18n="copy"></button>
  </details>`;

  // ───────────── operation controls ─────────────
  const rN = $('#rN'), rL = $('#rL'), rJ = $('#rJ'), rF = $('#rF');
  const syncSliders = () => {
    rN.value = P.nSet; rL.value = P.loadPct; rJ.value = P.J2; rF.value = Math.round(P.fillSet * 100);
    $('#oN').textContent = `${fmt(P.nSet)} rpm`;
    $('#oL').textContent = `${fmt(P.loadPct)} % · ${fmt((P.loadPct / 100) * TN)} N·m`;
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
  $('#bRefill').addEventListener('click', () => { physics.reset(); flow.resetSpray(); syncSliders(); });

  // ───────────── scenarios ─────────────
  const scen = $('#scen');
  for (const id of 'ABCDEFG') {
    const b = h(`<button class="scen-btn" data-s="${id}"><b>${id}</b><span data-i18n="sc.${id}"></span></button>`);
    b.addEventListener('click', () => {
      ctx.stopPresentation?.();
      history.clear();
      flow.resetSpray();
      scenarios.run(id);
      if (id === 'G' || id === 'E') view.setMode('cutaway');
      if (id === 'B' || id === 'F') { if (view.st.mode === 'external' || view.st.mode === 'exploded') view.setMode('cutaway'); }
      syncModes();
      syncSliders();
      ui.scenario = id;
      renderScenDesc();
    });
    scen.appendChild(b);
  }
  function renderScenDesc() {
    scen.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.s === scenarios.active));
    $('#scenDesc').textContent = scenarios.active ? t(`scd.${scenarios.active}`) : '';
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
    for (const c of COMPONENTS) {
      const b = h(`<button class="comp"><span class="item">${c.item}</span><span>${c.name[L]}</span></button>`);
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
    const id = ui.selected;
    if (!id) { card.hidden = true; return; }
    const c = COMPONENT_MAP[id], L = getLang();
    const rotor = { pump: t('rotorP'), turbine: t('rotorT'), mixed: t('rotorM'), static: t('rotorS') }[c.rotor];
    card.innerHTML = `
      <button class="x" aria-label="${t('close')}">×</button>
      <div class="ic-item">${t('item')} ${c.item}</div>
      <h3>${c.name[L]}</h3>
      <div class="ic-rotor ${c.rotor}">${rotor}</div>
      <div class="ic-row"><span class="k">${t('material')}</span><span>${c.mat[L]} ${tagChip(c.tag)}</span></div>
      <div class="ic-row col"><span class="k">${t('function')}</span><p>${c.fn[L]}</p></div>`;
    card.hidden = false;
    card.querySelector('.x').addEventListener('click', () => select(null));
  }
  view.onPick = (id) => select(id);

  // ───────────── data block ─────────────
  function renderData() {
    const rows = [
      ['ØDA', FAD395.DA], ['LG', FAD395.LG], ['L1', FAD395.L1], ['D1 max', FAD395.D1max], ['D2 max', FAD395.D2max],
      ['N-EUPEX D3', FAD395.D3], ['S', FAD395.S], ['A', FAD395.A], ['n_Kmax', FAD395.nKmax], ['m', FAD395.mass],
      ['Motor', { ...FAD395.motorFrame, v: `${FAD395.motorFrame.v} · ${FAD395.motorPower.v} kW` }], ['Oil', FAD395.oilFill],
    ];
    const docs = Object.entries(DOCUMENTED).map(([k, d]) => `<tr><td>${k}</td><td>${d.v}</td><td>${tagChip(d.tag)} <small>${d.ref}</small></td></tr>`).join('');
    $('#dataBlock').innerHTML = `
      <p class="muted small">${t('tagHelp')}</p>
      <table class="dt"><tbody>
        ${rows.map(([k, d]) => `<tr><td>${k}</td><td>${d.v} ${d.unit}</td><td>${tagChip(d.tag)} <small>p. ${d.ref}</small></td></tr>`).join('')}
        ${docs}
        <tr><td>T_N</td><td>${fmt(TN, 1)} N·m</td><td>${tagChip('C')} <small>45 kW @ ${MODEL.n_N} rpm (A)</small></td></tr>
        <tr><td>Model</td><td>T = K·f(FG)·ω²·(1−e^(−s/s₀))</td><td>${tagChip('A')}</td></tr>
        <tr><td>Thermal</td><td>C·dϑ/dt = P_V − hA(n)·Δϑ</td><td>${tagChip('A')}</td></tr>
      </tbody></table>
      <p class="muted small"><b>${t('calcRel')}:</b> s = 100·(n₁−n₂)/n₁ · ω = 2π·n/60 · P = T·n/9550 · P_V = P₁−P₂ · η = 100·P₂/P₁ ≈ n₂/n₁</p>
      <p class="muted small">${t('srcCat')}: ${SOURCES.catalogue}<br>${t('srcProd')}: ${SOURCES.productPage}</p>
      <p class="muted small">${t('cfdNote')}</p>`;
  }

  // ───────────── export command builder ─────────────
  const ex = { preset: 'fhd', fps: 30, dur: 82, ui: false };
  function renderCmd() {
    $('#exPreset').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === ex.preset));
    $('#exFps').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.f) === ex.fps));
    $('#oD').textContent = `${ex.dur} s`;
    $('#exCmd').textContent = `npm run export:video -- --preset ${ex.preset} --fps ${ex.fps} --duration ${ex.dur}${ex.ui ? ' --ui' : ''} --lang ${getLang()}`;
  }
  $('#exPreset').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ex.preset = b.dataset.p; renderCmd(); } });
  $('#exFps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ex.fps = Number(b.dataset.f); renderCmd(); } });
  $('#rD').addEventListener('input', (e) => { ex.dur = Number(e.target.value); renderCmd(); });
  $('#cUI').addEventListener('change', (e) => { ex.ui = e.target.checked; renderCmd(); });
  $('#bCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#exCmd').textContent); $('#bCopy').textContent = t('copied'); setTimeout(() => applyDom(panel), 1200); } catch { /* clipboard unavailable */ }
  });

  // ───────────── HUD (live parameters) ─────────────
  const hud = $('#hud');
  const HUD = [
    ['n1', 'p.n1', 'rpm', 0, 'C'], ['n2', 'p.n2', 'rpm', 0, 'C'], ['slip', 'p.slip', '%', 2, 'C'],
    ['Tin', 'p.Tin', 'N·m', 0, 'A'], ['Tout', 'p.Tout', 'N·m', 0, 'A'],
    ['Pin', 'p.Pin', 'kW', 1, 'C'], ['Pout', 'p.Pout', 'kW', 1, 'C'], ['Ploss', 'p.Ploss', 'kW', 2, 'C'],
    ['eff', 'p.eff', '%', 1, 'C'], ['temp', 'p.temp', '°C', 0, 'A'],
  ];
  hud.innerHTML = `<div class="hud-grid">${HUD.map(([k, l, u, , tg]) => `
      <div class="hc" data-k="${k}"><div class="hl"><span data-i18n="${l}"></span>${tagChip(tg)}</div>
      <div class="hv"><b id="h_${k}">—</b><i>${u}</i></div></div>`).join('')}</div>
    <div class="thermo"><div class="tbar"><div id="tFill"></div><span class="m85"></span><span class="m140"></span></div><span id="tState"></span></div>
    <div class="hud-foot"><span id="fillTxt"></span><span id="thermalTxt" class="warn-t"></span></div>`;
  const hv = Object.fromEntries(HUD.map(([k]) => [k, $(`#h_${k}`)]));

  // ───────────── alerts / status ─────────────
  const alerts = $('#alerts');
  let lastAlertKey = '';
  function status(r) {
    if (r.estop) return ['estop', 'st.estop'];
    if (r.plugMelted) return ['plug', 'st.plug'];
    if (r.tripped) return ['trip', 'st.trip'];
    if (r.motorOn && r.n1 > 300 && r.n2 < 0.1 * r.n1) return ['stall', 'st.stall'];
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

  // ───────────── fusible plug inset (educational animation) ─────────────
  const inset = $('#plugInset');
  inset.innerHTML = `
    <div class="pi-head" data-i18n="plugTitle"></div>
    <svg viewBox="0 0 220 150" class="pi-svg">
      <defs><linearGradient id="gHex" x1="0" x2="1"><stop offset="0" stop-color="#8c6a2e"/><stop offset=".5" stop-color="#e2c37a"/><stop offset="1" stop-color="#8c6a2e"/></linearGradient></defs>
      <rect x="0" y="96" width="220" height="54" fill="#0b58a8"/><rect x="0" y="96" width="220" height="3" fill="#3d86d6"/>
      <text x="8" y="142" fill="#bcd6f5" font-size="9" font-family="Inter">housing wall / Gehäusewand</text>
      <rect x="0" y="122" width="220" height="10" fill="url(#oilG)" opacity="0"/>
      <rect x="84" y="70" width="52" height="60" fill="url(#gHex)" stroke="#5b4520"/>
      <rect x="92" y="60" width="36" height="12" rx="2" fill="url(#gHex)" stroke="#5b4520"/>
      <rect id="piCore" x="103" y="58" width="14" height="74" fill="#d7dde4" stroke="#7c8792"/>
      <g id="piJet" opacity="0">
        <path d="M110 58 C 108 40, 100 25, 86 8" stroke="#ffa21f" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M110 58 C 114 38, 124 22, 140 6" stroke="#ffb347" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
        <circle cx="80" cy="12" r="3" fill="#ffa21f"/><circle cx="148" cy="10" r="2.5" fill="#ffb347"/><circle cx="96" cy="4" r="2" fill="#ffa21f"/>
      </g>
      <rect x="150" y="14" width="10" height="70" rx="5" fill="#1a2230" stroke="#3a4658"/>
      <rect id="piTh" x="152" y="80" width="6" height="2" rx="3" fill="#ff8a3d"/>
      <line x1="146" x2="164" y1="${84 - (140 / 160) * 66}" y2="${84 - (140 / 160) * 66}" stroke="#ff4d4d" stroke-dasharray="2 2"/>
      <text x="166" y="${87 - (140 / 160) * 66}" fill="#ff8080" font-size="9" font-family="JetBrains Mono">140 °C</text>
      <text id="piTemp" x="166" y="80" fill="#e6edf6" font-size="10" font-family="JetBrains Mono">25 °C</text>
    </svg>
    <div class="pi-state" id="piState"></div>
    <div class="pi-hint muted small" data-i18n="plugHint"></div>`;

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
    legend.innerHTML = `<div class="fl-title">${t('legendV')}</div><div class="fl-ramp"></div><div class="fl-ends"><span>${t('vLow')}</span><span>${t('vHigh')}</span></div>
      <div class="fl-note">${t('slFrame')}</div><div class="fl-note warn-t">${t('cfdNote')}</div>`;
  }

  // ───────────── language ─────────────
  $('#langSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLang(b.dataset.lang); });
  onLang(() => {
    applyDom();
    $('#langSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
    renderCompList(); renderInfo(); renderData(); renderCmd(); renderLegend(); renderScenDesc(); syncSliders(); syncAnim();
    view.refreshLabelText();
    if (ui.captionKey) ui.caption(ui.captionKey);
    $('#btnPresent').textContent = t(ctx.presenting?.() ? 'stopPresent' : 'present');
  });

  // ───────────── top actions ─────────────
  $('#btnFull').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen()?.catch?.(() => {});
    else document.documentElement.requestFullscreen?.()?.catch?.(() => {});
  });
  $('#btnCharts').addEventListener('click', () => setDash(!ui.dashOpen));
  $('#dashToggle').addEventListener('click', () => setDash(!ui.dashOpen));
  function setDash(open) {
    ui.dashOpen = open;
    document.body.classList.toggle('dash-closed', !open);
    $('#dashToggle').textContent = open ? '▾' : '▴';
    ctx.layout?.();
  }

  function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

  // ───────────── per-frame UI update (throttled by caller) ─────────────
  function update(r) {
    hv.n1.textContent = fmt(r.n1, 0);
    hv.n2.textContent = fmt(r.n2, 0);
    hv.slip.textContent = r.n1 > 1 ? fmt(r.slip, r.slip < 10 ? 2 : 1) : '—';
    hv.Tin.textContent = fmt(r.Tin, 0);
    hv.Tout.textContent = fmt(r.Tout, 0);
    hv.Pin.textContent = fmt(r.Pin, 1);
    hv.Pout.textContent = fmt(r.Pout, 1);
    hv.Ploss.textContent = fmt(r.Ploss, 2);
    hv.eff.textContent = r.eff == null ? '—' : fmt(Math.max(0, r.eff), 1);
    hv.temp.textContent = fmt(r.temp, 0);
    const [ts, tk] = thermalState(r);
    $('#tFill').style.width = `${Math.min(100, (r.temp / 160) * 100)}%`;
    $('#tFill').className = ts;
    $('#tState').textContent = t(tk);
    $('#tState').className = ts;
    $('#fillTxt').textContent = `${t('p.fill')}: ${fmt(r.fill * 100, 0)} %`;
    $('#thermalTxt').textContent = P.thermalScale > 1 ? t('thermalFast', { k: P.thermalScale }) : '';
    const [sk, stxt] = status(r);
    $('#stDot').className = `status-dot ${sk}`;
    $('#stText').textContent = t(stxt);
    $('#bRefill').hidden = !r.plugMelted;
    $('#bStart').disabled = r.plugMelted;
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
      const th = Math.min(160, r.temp);
      const hgt = (th / 160) * 66;
      const el = $('#piTh');
      el.setAttribute('y', 84 - hgt); el.setAttribute('height', Math.max(2, hgt));
      $('#piTemp').textContent = `${fmt(r.temp, 0)} °C`;
      $('#piTemp').setAttribute('y', 87 - hgt);
      const melt = r.plugMelted;
      $('#piCore').setAttribute('fill', melt ? '#1a1f26' : r.temp > 120 ? '#f3c7a0' : '#d7dde4');
      $('#piJet').setAttribute('opacity', melt && r.fill > 0.02 ? 1 : 0);
      $('#piState').textContent = melt ? t('plugMelt') : t('plugOk');
      $('#piState').className = `pi-state ${melt ? 'melt' : ''}`;
    }
    // flow legend
    legend.hidden = !(flow.state.mode === 'velocity' && flow.state.showParticles && (view.st.cut > 0.5 || view.st.opacity < 0.5));
    renderScenDesc();
    syncModes();
  }

  // init
  setLang(getLang());
  syncSliders();
  syncAnim();
  renderCmd();
  syncModes();

  return Object.assign(ui, { update, select, syncSliders, syncModes, setDash, renderScenDesc });
}
