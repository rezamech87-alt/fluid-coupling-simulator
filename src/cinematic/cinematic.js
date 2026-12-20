import * as THREE from 'three';
import { getLang } from '../ui/i18n.js';
import { MODEL } from '../data/fludexData.js';

/**
 * Cinematic presentation: a deterministic 82 s timeline (time-scalable for video export).
 * Each scene defines a camera shot as a function of its local progress u ∈ [0, 1]; consecutive shots
 * are cross-blended. Events (mode changes, physics commands) fire when the timeline crosses their time.
 */
export const BASE_DURATION = 82;

const CAPTIONS = {
  s1: { en: ['Hydrodynamic fluid coupling', 'FAD type · size 395 · with N-EUPEX D add-on coupling'], de: ['Hydrodynamische Strömungskupplung', 'Bauart FAD · Größe 395 · mit N-EUPEX-D-Anbaukupplung'] },
  s2: { en: ['Cast aluminium housing, bolted flange joint', 'Hollow shaft on the motor side · flexible N-EUPEX coupling on the output side'], de: ['Gehäuse aus Aluminiumguss, verschraubte Flanschverbindung', 'Hohlwelle auf der Motorseite · elastische N-EUPEX-Kupplung auf der Abtriebsseite'] },
  s3: { en: ['Exploded view in assembly order', 'Pump impeller (105) on the hollow shaft — turbine runner integral with housing (101)'], de: ['Explosionsdarstellung in Montagereihenfolge', 'Pumpenrad (105) auf der Hohlwelle — Turbinenrad im Gehäuse (101) integriert'] },
  s4: { en: ['Cutaway', 'Two radially bladed wheels in one oil-filled working chamber — no mechanical connection'], de: ['Schnittmodell', 'Zwei radial beschaufelte Räder in einem ölgefüllten Arbeitsraum — ohne mechanische Verbindung'] },
  s5: { en: ['Motor start', 'The pump impeller runs up with the motor — slip is 100 % at the first instant'], de: ['Motorstart', 'Das Pumpenrad läuft mit dem Motor hoch — im ersten Moment beträgt der Schlupf 100 %'] },
  s6: { en: ['Soft start of the driven machine', 'Oil circulation builds up and the turbine runner accelerates gradually'], de: ['Sanfter Anlauf der Arbeitsmaschine', 'Die Ölzirkulation baut sich auf, das Turbinenrad beschleunigt allmählich'] },
  s7: { en: ['Contact-free torque transmission (Föttinger principle)', 'Circulation needs a speed difference: ≈ 2 % slip at rated load'], de: ['Berührungslose Drehmomentübertragung (Föttinger-Prinzip)', 'Zirkulation braucht eine Drehzahldifferenz: ≈ 2 % Schlupf bei Nennlast'] },
  s8: { en: ['Increased load → overload', 'Slip and losses rise; at blocked output all input power becomes heat — the drive must be shut down'], de: ['Erhöhte Last → Überlast', 'Schlupf und Verluste steigen; bei blockiertem Abtrieb wird die gesamte Leistung zu Wärme — der Antrieb muss abschalten'] },
  s9: { en: ['In the drivetrain', 'Motor → fluid coupling → gear unit → belt conveyor'], de: ['Im Antriebsstrang', 'Motor → Strömungskupplung → Getriebe → Gurtförderer'] },
  s10: { en: ['Fluid coupling FAD 395', 'Independent educational simulation inspired by Flender FLUDEX — not an official Flender tool'], de: ['Strömungskupplung FAD 395', 'Unabhängige Lernsimulation, inspiriert von Flender FLUDEX — kein offizielles Flender-Werkzeug'] },
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const orbit = (r, h, ang, target = V(0, 0, 0)) => ({ pos: V(target.x + r * Math.sin(ang), target.y + h, target.z + r * Math.cos(ang)), target });
const lerpShot = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k) });
const ss = (x) => x * x * (3 - 2 * x);
const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);

/** Shots: [start, end, fn(u) → {pos, target}] in base timeline seconds. */
const SHOTS = [
  [0, 7, (u) => orbit(THREE.MathUtils.lerp(2.1, 1.25, smoother(u)), THREE.MathUtils.lerp(0.05, 0.22, u), THREE.MathUtils.lerp(0.25, 0.75, u), V(0, -0.02, 0))],
  [7, 17, (u) => orbit(THREE.MathUtils.lerp(1.15, 0.95, ss(u)), 0.32 - 0.12 * Math.sin(u * Math.PI), 0.75 + smoother(u) * Math.PI * 1.25, V(0.01, -0.01, 0))],
  [17, 25, (u) => lerpShot({ pos: V(0.45, 0.42, 1.65), target: V(0, 0, 0) }, { pos: V(1.05, 0.5, 1.75), target: V(0.04, 0, 0) }, smoother(u))],
  [25, 33, (u) => lerpShot({ pos: V(1.0, 0.45, 1.3), target: V(0, 0, 0) }, { pos: V(0.58, 0.6, 0.86), target: V(-0.03, 0.03, 0.03) }, smoother(u))],
  [33, 41, (u) => lerpShot({ pos: V(0.786, 0.75, 1.1), target: V(-0.04, 0.05, 0.05) }, { pos: V(0.378, 0.556, 0.836), target: V(-0.07, 0.08, 0.08) }, smoother(u))],
  [41, 49, (u) => lerpShot({ pos: V(-0.276, 0.552, 0.812), target: V(-0.08, 0.09, 0.07) }, { pos: V(-0.046, 0.66, 0.738), target: V(-0.06, 0.1, 0.08) }, smoother(u))],
  [49, 57, (u) => lerpShot({ pos: V(0.448, 0.576, 0.832), target: V(-0.07, 0.1, 0.09) }, { pos: V(0.112, 0.52, 0.664), target: V(-0.07, 0.1, 0.09) }, smoother(u))],
  [57, 66, (u) => lerpShot({ pos: V(0.7, 0.5, 0.9), target: V(-0.02, 0.04, 0.02) }, { pos: V(0.95, 0.45, 1.05), target: V(0, 0.02, 0) }, smoother(u))],
  [66, 74, (u) => lerpShot({ pos: V(3.975, 2.155, 4.1), target: V(-0.4, -0.12, -0.4) }, { pos: V(2.062, 1.462, 3.337), target: V(-0.25, -0.1, -0.35) }, smoother(u))],
  [74, 82, (u) => orbit(THREE.MathUtils.lerp(1.25, 1.1, smoother(u)), 0.2, 0.55 + 0.35 * smoother(u), V(0, -0.015, 0))],
];
const BLEND = 1.4;

export function createCinematic(ctx) {
  const { stage, view, physics, flow, ui } = ctx;
  const st = { active: false, t: 0, duration: BASE_DURATION, fired: new Set(), exposure: stage.renderer.toneMappingExposure, aspectK: 1 };

  const EVENTS = [
    [0, () => {
      physics.reset();
      Object.assign(physics.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
      view.setMode('external', { instant: true, camera: false });
      view.setLabels(false);
      flow.state.mode = 'amber';
      flow.resetSpray();
      ui.caption('s1');
    }],
    [7, () => ui.caption('s2')],
    [8.5, () => view.setLabels(true)],
    [15.5, () => view.setLabels(false)],
    [17, () => { view.setMode('exploded', { camera: false }); ui.caption('s3'); }],
    [18.5, () => view.setLabels(true)],
    [24.5, () => view.setLabels(false)],
    [25, () => { view.setMode('external', { camera: false }); ui.caption(null); }],
    [28.5, () => { view.setMode('cutaway', { camera: false }); ui.caption('s4'); }],
    [33, () => {
      physics.reset();
      Object.assign(physics.st, { loadPct: 85, J2: 45, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
      physics.start();
      ui.onStart?.();
      flow.state.mode = 'amber';
      ui.caption('s5');
    }],
    [41, () => ui.caption('s6')],
    [45, () => { flow.state.mode = 'velocity'; }],
    [49, () => { view.setMode('flow', { camera: false }); ui.caption('s7'); }],
    [57, () => { view.setMode('cutaway', { camera: false }); flow.state.mode = 'velocity'; ui.caption('s8'); }],
    [59.5, () => { physics.st.blocked = true; physics.st.monitoring = true; physics.st.thermalScale = 12; }],
    [66, () => {
      physics.reset();
      Object.assign(physics.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
      physics.settle();
      flow.state.mode = 'amber';
      view.setMode('drivetrain', { camera: false });
      view.setLabels(true);
      ui.caption('s9');
    }],
    [73.5, () => view.setLabels(false)],
    [74, () => { view.setMode('external', { camera: false }); ui.caption(null); }],
    [75.5, () => ui.titleCard(true)],
  ];

  function captionText(key) {
    const c = CAPTIONS[key];
    return c ? c[getLang()] : null;
  }

  function shotAt(tb) {
    let i = SHOTS.findIndex(([a, b]) => tb >= a && tb < b);
    if (i < 0) i = SHOTS.length - 1;
    const [a, b, fn] = SHOTS[i];
    const u = Math.min(1, Math.max(0, (tb - a) / (b - a)));
    let shot = fn(u);
    if (i > 0 && tb - a < BLEND) {
      const [pa, pb, pfn] = SHOTS[i - 1];
      void pa; void pb;
      shot = lerpShot(pfn(1), shot, smoother((tb - a) / BLEND));
    }
    return shot;
  }

  /** Advance the timeline by dt real seconds (returns base-timeline dt for physics). */
  function update(dt) {
    if (!st.active) return 0;
    const k = BASE_DURATION / st.duration;
    st.t += dt;
    const tb = st.t * k;
    for (const [i, [te, fn]] of EVENTS.entries()) if (tb >= te && !st.fired.has(i)) { st.fired.add(i); fn(); }
    // load ramp in scene 8
    if (tb >= 57 && tb < 59.5) physics.st.loadPct = 100 + 70 * ss(Math.min(1, (tb - 57) / 2.3));
    // camera
    const shot = shotAt(Math.min(BASE_DURATION - 1e-3, tb));
    const kd = st.aspectK;
    stage.camera.position.copy(shot.target).add(shot.pos.clone().sub(shot.target).multiplyScalar(kd));
    stage.controls.target.copy(shot.target);
    stage.camera.lookAt(shot.target);
    // light reveal and final fade
    const fadeIn = ss(Math.min(1, tb / 3.5));
    const fadeOut = 1 - ss(Math.min(1, Math.max(0, (tb - (BASE_DURATION - 1.6)) / 1.6)));
    stage.renderer.toneMappingExposure = st.exposure * (0.04 + 0.96 * fadeIn) * (0.02 + 0.98 * fadeOut);
    // depth of field focus on the target
    stage.bokeh.uniforms.focus.value = stage.camera.position.distanceTo(shot.target);
    stage.bokeh.uniforms.aperture.value = 0.0012 * (stage.camera.position.distanceTo(shot.target) < 1 ? 1.4 : 1);
    ui.timeline?.(tb / BASE_DURATION);
    return dt * k;
  }

  function start({ duration = BASE_DURATION } = {}) {
    st.active = true;
    st.t = 0;
    st.duration = duration;
    st.fired.clear();
    st.exposure = 1.05;
    stage.controls.enabled = false;
    stage.controls.autoRotate = false;
    stage.setQuality({ ao: true, dof: true });
    ui.titleCard(false);
    document.body.classList.add('presenting');
  }
  function stop() {
    st.active = false;
    stage.controls.enabled = true;
    stage.renderer.toneMappingExposure = 1.05;
    stage.setQuality({ ao: ui.aoEnabled?.() ?? true, dof: false });
    ui.caption(null);
    ui.titleCard(false);
    document.body.classList.remove('presenting');
  }
  const done = () => st.t * (BASE_DURATION / st.duration) >= BASE_DURATION;

  return { st, start, stop, update, done, captionText };
}
