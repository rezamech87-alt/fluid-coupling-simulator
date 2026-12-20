import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { COMPONENTS } from '../model/components.js';
import { t, getLang } from '../ui/i18n.js';

/**
 * Visualization modes with smooth, time-based transitions (deterministic for video capture):
 *   external · cutaway · transparent · exploded · flow · drivetrain
 * Animated quantities: explode (0…1), cut (0…1 → clipping plane offset), housing opacity, drivetrain visibility.
 */
export const MODES = ['external', 'cutaway', 'transparent', 'exploded', 'flow', 'drivetrain'];

const CAM = {
  external: { pos: [1.22, 0.5, 1.36], target: [0, -0.01, 0] },
  cutaway: { pos: [0.78, 0.74, 1.16], target: [-0.02, 0.02, 0.02] },
  transparent: { pos: [1.25, 0.45, 1.3], target: [0, 0, 0] },
  exploded: { pos: [0.55, 0.62, 2.05], target: [0.03, 0.0, 0] },
  flow: { pos: [0.44, 0.6, 0.86], target: [-0.06, 0.08, 0.07] },
  drivetrain: { pos: [3.3, 2.0, 3.7], target: [-0.6, -0.15, -0.45] },
};

export function createViewController({ stage, coupling, mats, flow, drivetrain, M }) {
  const st = {
    mode: 'external',
    explode: 0, cut: 0, opacity: 1, dt: 0,
    target: { explode: 0, cut: 0, opacity: 1, drivetrain: 0 },
    userOpacity: 1, // housing transparency slider (1 = opaque)
    labels: false,
    flowVisible: true,
    camAnim: null,
  };

  // ───────────── labels ─────────────
  const labelObjs = [];
  for (const c of COMPONENTS) {
    if (c.context) continue;
    const el = document.createElement('div');
    el.className = 'part-label';
    el.innerHTML = `<i></i><span></span>`;
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); api.onPick?.(c.id); });
    const o = new CSS2DObject(el);
    o.userData.id = c.id;
    o.visible = false;
    stage.scene.add(o);
    labelObjs.push(o);
  }
  const dtLabels = [
    ['dt.motor', [-0.62, 0.34, 0]], ['dt.coupling', [0.0, 0.33, 0.05]], ['dt.gear', [0.67, 0.34, 0]],
    ['dt.pulley', [0.75, 0.3, -1.0]], ['dt.belt', [-2.2, 0.32, -1.02]],
  ].map(([key, p]) => {
    const el = document.createElement('div');
    el.className = 'part-label dt';
    el.innerHTML = `<i></i><span></span>`;
    const o = new CSS2DObject(el);
    o.position.set(...p);
    o.userData.key = key;
    o.visible = false;
    stage.scene.add(o);
    return o;
  });
  function refreshLabelText() {
    const L = getLang();
    for (const o of labelObjs) {
      const c = COMPONENTS.find((x) => x.id === o.userData.id);
      o.element.querySelector('span').textContent = `${c.item !== '—' && !c.item.startsWith('Part') ? c.item + ' · ' : ''}${c.name[L]}`;
    }
    for (const o of dtLabels) o.element.querySelector('span').textContent = t(o.userData.key);
    flow.markers.forEach((m, i) => { m.element.querySelector('span').textContent = t(`flow.${i + 1}`); });
  }

  // ───────────── mode handling ─────────────
  function setMode(mode, { instant = false, camera = true } = {}) {
    st.mode = mode;
    const T = st.target;
    T.explode = mode === 'exploded' ? 1 : 0;
    T.cut = mode === 'cutaway' || mode === 'flow' ? 1 : 0;
    T.opacity = mode === 'transparent' ? Math.min(st.userOpacity, 0.16) : st.userOpacity;
    T.drivetrain = mode === 'drivetrain' ? 1 : 0;
    flow.state.showStreamlines = mode === 'flow';
    flow.state.showArrows = mode === 'flow';
    if (mode === 'flow') flow.state.mode = 'velocity';
    if (instant) { st.explode = T.explode; st.cut = T.cut; st.opacity = T.opacity; }
    if (camera) flyTo(CAM[mode], instant ? 0 : 1.6);
    document.body.dataset.mode = mode;
  }
  function setUserOpacity(op) {
    st.userOpacity = op;
    st.target.opacity = st.mode === 'transparent' ? Math.min(op, 0.16) : op;
  }

  // ───────────── camera fly-to (eased, interruptible by the user) ─────────────
  function flyTo(view, dur = 1.6) {
    const from = { pos: stage.camera.position.clone(), target: stage.controls.target.clone() };
    const to = { pos: new THREE.Vector3(...view.pos), target: new THREE.Vector3(...view.target) };
    if (dur <= 0) {
      stage.camera.position.copy(to.pos);
      stage.controls.target.copy(to.target);
      st.camAnim = null;
      return;
    }
    st.camAnim = { from, to, t: 0, dur };
  }
  stage.controls.addEventListener('start', () => { st.camAnim = null; });
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // ───────────── selection & highlight ─────────────
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let highlighted = null;
  const saved = new Map();
  function clipped(p) {
    // intersection clipping: removed only if on the negative side of both planes
    return mats.cutPlanes.every((pl) => pl.distanceToPoint(p) < 0);
  }
  function pick(clientX, clientY) {
    const rect = stage.renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, stage.camera);
    const hits = raycaster.intersectObjects(coupling.pickables, false);
    for (const h of hits) {
      let o = h.object, vis = true;
      while (o) { if (!o.visible) { vis = false; break; } o = o.parent; }
      if (!vis) continue;
      if (h.object.userData.isCap && st.cut < 0.05) continue;
      if (st.cut > 0.05 && clipped(h.point)) continue;
      const id = h.object.userData.componentId;
      if ((id === 'housing' || id === 'cover') && st.opacity < 0.5) continue;
      if (id === 'chamber' && !(st.mode === 'flow' || st.mode === 'cutaway')) continue;
      return id;
    }
    return null;
  }
  function highlight(id) {
    for (const [mesh, mat] of saved) mesh.material = mat;
    saved.clear();
    highlighted = id;
    if (!id) return;
    for (const mesh of coupling.parts[id].meshes) {
      const orig = mesh.material;
      const mk = (m) => {
        const c = m.clone();
        c.clippingPlanes = m.clippingPlanes;
        if (c.emissive) { c.emissive = new THREE.Color(0x1f6fff); c.emissiveIntensity = 0.55; }
        return c;
      };
      mesh.material = Array.isArray(orig) ? orig.map(mk) : mk(orig);
      saved.set(mesh, orig);
    }
  }

  // ───────────── per-frame update ─────────────
  const tmp = new THREE.Vector3();
  function approach(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  let dtVis = 0;
  function update(dt) {
    const T = st.target;
    st.explode = approach(st.explode, T.explode, 2.6, dt);
    st.cut = approach(st.cut, T.cut, 3.2, dt);
    st.opacity = approach(st.opacity, T.opacity, 3.0, dt);
    dtVis = approach(dtVis, T.drivetrain, 3.0, dt);
    if (Math.abs(st.explode - T.explode) < 1e-4) st.explode = T.explode;
    if (Math.abs(st.cut - T.cut) < 1e-4) st.cut = T.cut;

    // cut planes: constant c > housing radius → nothing clipped; 0 → quarter removed
    const c = (1 - st.cut) * 0.26;
    for (const pl of mats.cutPlanes) pl.constant = c;
    coupling.setCaps(st.cut > 0.01 && st.opacity > 0.9);

    // housing transparency
    const op = st.opacity;
    const transparent = op < 0.995;
    for (const m of [M.paint, M.castAlHousing]) {
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
      m.opacity = op;
      m.depthWrite = !transparent;
    }
    for (const id of ['housing', 'cover']) for (const mesh of coupling.parts[id].meshes) {
      mesh.castShadow = op > 0.6;
      mesh.renderOrder = transparent ? 8 : 0;
    }
    // inner cast surfaces of housing also fade (they share castAl with the pump, so fade via a dedicated clone)
    coupling.setEdges(Math.max(0, 1 - op / 0.85) * 0.75);

    // drivetrain context
    drivetrain.root.visible = dtVis > 0.02;
    drivetrain.root.traverse((o) => {
      if (o.material && !o.userData.keepOpacity) {
        const mm = o.material;
        if (mm.userData.baseOpacity === undefined) mm.userData.baseOpacity = mm.opacity;
        const f = THREE.MathUtils.clamp(dtVis, 0, 1);
        const tr = f < 0.99 || mm.userData.baseOpacity < 1;
        if (mm.transparent !== tr) { mm.transparent = tr; mm.needsUpdate = true; }
        mm.opacity = mm.userData.baseOpacity * f;
      }
    });
    // context shafts: hidden in exploded view (they would fly away) — keep visible otherwise
    for (const id of ['motorShaft', 'outputShaft']) coupling.parts[id].slot.visible = st.explode < 0.02 || dtVis > 0.5 ? true : st.explode < 0.6;

    // labels
    const showCoupLabels = st.labels && dtVis < 0.5;
    for (const o of labelObjs) {
      const id = o.userData.id;
      const vis = showCoupLabels && (id !== 'chamber' || st.cut > 0.5) && !(id.startsWith('bearing') && st.explode < 0.5 && st.cut < 0.5)
        && !(id === 'oring' && st.explode < 0.5) && !(id === 'retainer' && st.explode < 0.5);
      o.visible = vis;
      if (vis) coupling.anchorWorld(id, o.position);
      o.element.classList.toggle('sel', highlighted === id);
    }
    for (const o of dtLabels) o.visible = st.labels && dtVis > 0.5;

    // camera animation
    if (st.camAnim) {
      const a = st.camAnim;
      a.t += dt / a.dur;
      const k = ease(Math.min(1, a.t));
      stage.camera.position.lerpVectors(a.from.pos, a.to.pos, k);
      stage.controls.target.lerpVectors(a.from.target, a.to.target, k);
      if (a.t >= 1) st.camAnim = null;
    }
    void tmp;
  }

  const api = {
    st, setMode, setUserOpacity, flyTo, pick, highlight, update, refreshLabelText, CAM,
    get highlighted() { return highlighted; },
    setLabels(on) { st.labels = on; },
    get drivetrainVis() { return dtVis; },
    onPick: null,
  };
  return api;
}
