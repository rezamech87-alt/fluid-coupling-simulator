import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-semi-condensed/500.css';
import '@fontsource/barlow-semi-condensed/600.css';
import './styles.css';

import * as THREE from 'three';
import { createStage } from './scene/stage.js';
import { createMaterials } from './model/materials.js';
import { createCouplingSet } from './model/couplingBuilder.js';
import { buildDrivetrain } from './model/drivetrain.js';
import { createOilFlow } from './flow/oilFlow.js';
import { createViewController, MODES } from './views/viewController.js';
import { createPhysics } from './sim/physics.js';
import { createScenarios } from './sim/scenarios.js';
import { createHistory, createCharts } from './ui/charts.js';
import { createUI } from './ui/panel.js';
import { createCinematic, BASE_DURATION } from './cinematic/cinematic.js';
import { setLang, t } from './ui/i18n.js';
import { TYPE_IDS } from './data/fludexData.js';

/*
 * Hydrodynamic fluid coupling simulator — application entry.
 * Independent educational simulation inspired by Flender FLUDEX (types FAD, FVD, FND). Not an official Flender tool.
 */
const q = new URLSearchParams(location.search);
const CAPTURE = q.has('capture');
if (CAPTURE) document.body.classList.add('capture');
const typeParam = (q.get('type') || '').toUpperCase();
const FIRST_TYPE = TYPE_IDS.includes(typeParam) ? typeParam : 'FAD';
if (q.get('lang')) setLang(q.get('lang') === 'de' ? 'de' : 'en');

const canvas = document.getElementById('viewport');
const stage = createStage(canvas, document.getElementById('labels'), { capture: CAPTURE });
const mats = createMaterials(stage.renderer);
const { M, CAP } = mats;

// ───────────── scene content ─────────────
const coupling = createCouplingSet({ M, CAP }, FIRST_TYPE);
stage.scene.add(coupling.root);
const drivetrain = buildDrivetrain(M);
stage.scene.add(drivetrain.root);
const flow = createOilFlow({ M, CAP });
flow.setCoupling(coupling.active);
stage.scene.add(flow.sceneSpray);

const view = createViewController({ stage, coupling, mats, flow, drivetrain, M });

// ───────────── simulation ─────────────
const physics = createPhysics(FIRST_TYPE);
const history = createHistory();
const scenarios = createScenarios(physics, {
  onStart: () => history.beginStartup(physics.st.t),
});

// ───────────── UI ─────────────
let cine = null;
const charts = createCharts(document.getElementById('chart'), history, () => {
  const { type, loadPct, J2, fillSet, nSet } = physics.st;
  return { ...physics.readout(), type, loadPct, J2, fillSet, nSet };
});
const ui = createUI({
  physics, view, flow, scenarios, history, stage, charts, setType,
  stopPresentation: () => { if (cine?.st.active && !CAPTURE) stopPresentation(); },
  onStart: () => history.beginStartup(physics.st.t),
  captionText: (k) => cine?.captionText(k),
  presenting: () => !!cine?.st.active,
});
ui.onStart = () => history.beginStartup(physics.st.t);

/** Switch between FAD, FVD and FND. A running scenario starts again, so the types can be compared directly. */
function setType(id) {
  if (cine?.st.active && !CAPTURE) stopPresentation();
  const scenario = scenarios.active, running = physics.st.motorOn;
  ui.select(null);
  physics.setType(id);
  flow.setCoupling(coupling.setType(id));
  view.onTypeChange();
  history.clear();
  if (scenario) scenarios.run(scenario);
  else if (running) physics.settle();
  ui.syncSliders();
  ui.renderType();
}

cine = createCinematic({ stage, view, physics, flow, ui });

function startPresentation() {
  ui.select(null);
  ui.setDrawer(false);
  scenarios.clear();
  history.clear();
  cine.start({ duration: BASE_DURATION });
  document.getElementById('btnPresent').textContent = t('stopPresent');
  layout();
}
function stopPresentation() {
  cine.stop();
  document.getElementById('btnPresent').textContent = t('present');
  view.setMode(view.st.mode);
  ui.syncModes();
  ui.syncSliders();
  layout();
}
document.getElementById('btnPresent').addEventListener('click', () => (cine.st.active ? stopPresentation() : startPresentation()));

// ───────────── layout: the 3D view fills its own area of the page ─────────────
const stageEl = document.getElementById('stage');
function layout() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  stage.resize(w, h);
  flow.setScale((h / (2 * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov) / 2))) * stage.renderer.getPixelRatio());
}
new ResizeObserver(layout).observe(stageEl);

// ───────────── picking (click without drag) ─────────────
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || cine.st.active) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 5) return;
  ui.select(view.pick(e.clientX, e.clientY));
});

// ───────────── keyboard shortcuts ─────────────
window.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input[type=text], textarea')) return;
  if (e.key === ' ' && e.target.closest('button, summary, input')) return; // space operates the focused control
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6') { if (cine.st.active) stopPresentation(); view.setMode(MODES[Number(k) - 1]); ui.syncModes(); }
  else if (k === ' ') { e.preventDefault(); if (physics.st.motorOn) physics.stop(); else if (physics.start()) history.beginStartup(physics.st.t); scenarios.clear(); }
  else if (k === 'e') { scenarios.clear(); physics.emergencyStop(); }
  else if (k === 'l') { view.setLabels(!view.st.labels); ui.syncModes(); }
  else if (k === 'p') { cine.st.active ? stopPresentation() : startPresentation(); }
  else if (k === 'escape') { if (cine.st.active) stopPresentation(); else if (ui.drawerOpen) ui.setDrawer(false); else ui.select(null); }
});

// ───────────── frame step (shared by the realtime loop and the deterministic capture) ─────────────
const vis = { thP: 0, thT: 0 };
const LABEL_OBSTACLES = ['#typePlate', '#infoCard', '#flowLegend', '#plugInset'].map((s) => document.querySelector(s));
let uiTimer = 0, chartTimer = 0, frameCount = 0;

function step(dt) {
  // timeline / physics
  let simDt = dt;
  if (cine.st.active) simDt = cine.update(dt);
  physics.advance(Math.min(simDt, 0.25));
  scenarios.step();
  const r = physics.readout();
  history.push(r);

  // visual rotation (stroboscopic slow-down; speeds and values shown are real)
  const animScale = cine.st.active ? 0.02 : ui.animScale;
  const dir = physics.st.dir;
  vis.thP += dir * r.w1 * animScale * dt;
  vis.thT += dir * r.w2 * animScale * dt;
  coupling.update({ thPump: vis.thP, thTurb: vis.thT, explode: view.st.explode });
  flow.update(dt, animScale, r, vis.thP, vis.thT);
  if (view.drivetrainVis > 0.02) drivetrain.update(dt, vis.thP, vis.thT, r.n2 * dir, Math.min(1, animScale * 15));
  view.update(dt);
  if (!cine.st.active) stage.controls.update(dt);

  // UI (throttled)
  uiTimer += dt; chartTimer += dt;
  if (uiTimer > 0.08 || CAPTURE) { uiTimer = 0; ui.update(r); }
  if (!CAPTURE && !cine.st.active && chartTimer > 0.1) { chartTimer = 0; charts.draw(); }

  // make room for the part information on the left
  const card = document.getElementById('infoCard');
  const shift = !card.hidden && !cine.st.active && stageEl.clientWidth > 700 ? 0.13 * stageEl.clientWidth : 0;
  stage.setShift(Math.abs(shift - stage.shift) < 0.5 ? shift : stage.shift + (shift - stage.shift) * (1 - Math.exp(-6 * dt)));

  view.spreadLabels(stageEl.clientWidth, stageEl.clientHeight);
  stage.render();
  flow.keepMarkersClear(stageEl, LABEL_OBSTACLES);
  frameCount++;
  if (frameCount === 2) document.getElementById('loading')?.classList.add('done');
}

// ───────────── initial state from URL ─────────────
if (q.has('nodash')) document.body.classList.add('side-closed');
layout();
view.onTypeChange();
view.setMode(MODES.includes(q.get('mode')) ? q.get('mode') : 'cutaway', { instant: true });
if (q.has('labels')) view.setLabels(true);
if (q.get('oil') === 'velocity') flow.state.mode = 'velocity';
if (q.get('chart')) ui.setChart(q.get('chart'));
const firstRun = q.get('run') || (CAPTURE ? '' : 'C'); // open with the coupling running at rated load
if (firstRun && 'ABCDEFG'.includes(firstRun)) scenarios.run(firstRun);
ui.syncSliders();
ui.syncModes();

// ───────────── realtime loop or deterministic capture ─────────────
if (!CAPTURE) {
  if (q.has('cinematic')) startPresentation();
  let last = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(dt);
    if (cine.st.active && cine.done()) stopPresentation();
  });
} else {
  // Driven frame-by-frame by scripts/export-video.mjs (Playwright). No wall-clock dependence.
  window.__capture = {
    async setup({ ui: withUi = false, duration = BASE_DURATION, lang = 'en', type = FIRST_TYPE } = {}) {
      setLang(lang === 'de' ? 'de' : 'en');
      if (type !== physics.st.type && TYPE_IDS.includes(type)) setType(type);
      document.body.classList.toggle('clean', !withUi);
      const portrait = window.innerHeight > window.innerWidth;
      document.body.classList.toggle('portrait', portrait);
      layout();
      cine.st.aspectK = portrait ? 1.95 : 1;
      cine.start({ duration });
      cine.st.aspectK = portrait ? 1.95 : 1;
      await document.fonts.ready;
      step(0);
      return { duration };
    },
    frame(fps) {
      step(1 / fps);
      return { t: cine.st.t, done: cine.done() };
    },
  };
  step(0);
  window.__captureReady = true;
}

window.__app = { step, layout, stage, coupling, view, physics, scenarios, flow, cine, ui, charts, history, drivetrain, mats, setType, THREE };
