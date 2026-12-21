import * as THREE from 'three';
import { getLang } from '../ui/i18n.js';
import { MODEL, COUPLING_TYPES } from '../data/fludexData.js';
import { TYPE_CAM } from '../views/viewController.js';

/**
 * Cinematic presentation: a deterministic 82 s timeline (time-scalable for video export).
 * Each scene defines a camera shot as a function of its local progress u ∈ [0, 1]; consecutive shots
 * are cross-blended. Events (mode changes, physics commands) fire when the timeline crosses their time.
 */
export const BASE_DURATION = 82;

/** Texts per scene. A function gets the coupling type ({ id, size, … }) and whether it has a delay chamber. */
const CAPTIONS = {
  s1: (ty) => ({
    en: ['Hydrodynamic fluid coupling', `Type ${ty.id}, size ${ty.size}, with N-EUPEX D add-on coupling`],
    de: ['Hydrodynamische Strömungskupplung', `Bauart ${ty.id}, Größe ${ty.size}, mit N-EUPEX-D-Anbaukupplung`],
  }),
  s2: (ty) => ({
    FAD: { en: ['The motor drives the hollow shaft', 'The cast aluminium housing belongs to the output side. The flexible coupling sits between housing and gear unit.'], de: ['Der Motor treibt die Hohlwelle', 'Das Gehäuse aus Aluminiumguss gehört zur Abtriebsseite. Die elastische Kupplung sitzt zwischen Gehäuse und Getriebe.'] },
    FVD: { en: ['The motor drives the housing', 'The torque enters through the flexible coupling and the delay chamber (115).'], de: ['Der Motor treibt das Gehäuse', 'Das Drehmoment kommt über die elastische Kupplung und die Verzögerungskammer (115).'] },
    FND: { en: ['The motor drives the housing', 'The hub carrier (120) sits on the motor shaft. Its hollow body is the large delay chamber.'], de: ['Der Motor treibt das Gehäuse', 'Der Nabenträger (120) sitzt auf der Motorwelle. Sein hohler Körper ist die große Verzögerungskammer.'] },
  }[ty.id]),
  s3: (ty) => (ty.id === 'FAD'
    ? { en: ['Exploded view in assembly order', 'Pump wheel (105) on the hollow shaft, turbine blades cast into the housing (101)'], de: ['Explosionsdarstellung in Montagereihenfolge', 'Pumpenrad (105) auf der Hohlwelle, Turbinenschaufeln im Gehäuse (101) angegossen'] }
    : { en: ['Exploded view in assembly order', 'Pump blades cast into the housing (101), turbine wheel (105) on the output shaft (106)'], de: ['Explosionsdarstellung in Montagereihenfolge', 'Pumpenschaufeln im Gehäuse (101) angegossen, Turbinenrad (105) auf der Abtriebswelle (106)'] }),
  s4: () => ({ en: ['Two bladed wheels in one oil-filled chamber', 'There is no mechanical connection between them.'], de: ['Zwei Schaufelräder in einem ölgefüllten Raum', 'Zwischen ihnen gibt es keine mechanische Verbindung.'] }),
  s5: (ty, delay) => (delay
    ? { en: ['Motor start', 'Part of the oil still waits in the delay chamber, so the torque begins low.'], de: ['Motorstart', 'Ein Teil des Öls wartet noch in der Verzögerungskammer. Das Drehmoment beginnt daher klein.'] }
    : { en: ['Motor start', 'The pump wheel runs up with the motor. At the first instant the slip is 100 %.'], de: ['Motorstart', 'Das Pumpenrad läuft mit dem Motor hoch. Im ersten Moment beträgt der Schlupf 100 %.'] }),
  s6: (ty, delay) => (delay
    ? { en: ['The oil returns slowly', 'It flows through small holes into the working chamber, and the torque rises.'], de: ['Das Öl läuft langsam zurück', 'Es fließt durch kleine Bohrungen in den Arbeitsraum, und das Drehmoment steigt.'] }
    : { en: ['Soft start of the driven machine', 'Oil circulation builds up and the turbine accelerates gradually.'], de: ['Sanfter Anlauf der Arbeitsmaschine', 'Die Ölzirkulation baut sich auf, die Turbine beschleunigt allmählich.'] }),
  s7: () => ({ en: ['The oil carries the torque', 'It only circulates if the two speeds differ: about 2 % slip at rated load.'], de: ['Das Öl überträgt das Drehmoment', 'Es zirkuliert nur, wenn sich die Drehzahlen unterscheiden: etwa 2 % Schlupf bei Nennlast.'] }),
  s8: () => ({ en: ['Overload and blocked output', 'Slip and losses rise. With a blocked output all input power becomes heat and the motor must be switched off.'], de: ['Überlast und blockierter Abtrieb', 'Schlupf und Verluste steigen. Bei blockiertem Abtrieb wird die gesamte Leistung zu Wärme, der Motor muss abschalten.'] }),
  s9: () => ({ en: ['In the drivetrain', 'Motor, fluid coupling, gear unit and belt conveyor'], de: ['Im Antriebsstrang', 'Motor, Strömungskupplung, Getriebe und Gurtförderer'] }),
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
      // types with a delay chamber start more slowly: a lighter load keeps the run-up within the scene
      const J2 = COUPLING_TYPES[physics.st.type].sim.delayShare > 0 ? 22 : 45;
      Object.assign(physics.st, { loadPct: 85, J2, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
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
    const ty = COUPLING_TYPES[physics.st.type];
    return CAPTIONS[key]?.(ty, ty.sim.delayShare > 0)[getLang()] ?? null;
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
    const tc = TYPE_CAM[physics.st.type];
    // scenes 25 … 66 s look at the cut, the others at the whole coupling; the drivetrain shot fits every type
    const cut = THREE.MathUtils.smoothstep(tb, 24, 26) * (1 - THREE.MathUtils.smoothstep(tb, 65, 67));
    const train = THREE.MathUtils.smoothstep(tb, 65, 67) * (1 - THREE.MathUtils.smoothstep(tb, 73.5, 75.5));
    const whole = 1 - cut - train;
    const kd = st.aspectK * (train + cut * (tc.dist.flow || 1) + whole * (THREE.MathUtils.lerp(tc.dist.external || 1, tc.dist.exploded || 1, THREE.MathUtils.smoothstep(tb, 16.5, 19))));
    shot.target.x += cut * (tc.dx.flow || 0);
    shot.pos.x += cut * (tc.dx.flow || 0);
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
