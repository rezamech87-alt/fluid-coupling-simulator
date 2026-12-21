import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { componentsFor } from '../model/components.js';
import { t, getLang } from '../ui/i18n.js';

/**
 * Visualization modes with smooth, time-based transitions (deterministic for video capture):
 *   external · cutaway · transparent · exploded · flow · drivetrain
 * Animated quantities: explode (0…1), cut (0…1 → clipping plane offset), housing opacity, drivetrain visibility.
 */
export const MODES = ['external', 'cutaway', 'transparent', 'exploded', 'flow', 'drivetrain'];

/** Camera per mode, drawn for the FAD. `asp` is the narrowest picture format the shot fits; narrower views step back. */
const CAM = {
  external: { pos: [0.98, 0.42, 1.12], target: [0, -0.01, 0], asp: 1.25 },
  cutaway: { pos: [0.66, 0.62, 1.0], target: [-0.02, 0.01, 0.02], asp: 1.25 },
  transparent: { pos: [1.0, 0.38, 1.06], target: [0, 0, 0], asp: 1.25 },
  exploded: { pos: [0.55, 0.62, 2.05], target: [0.03, 0.0, 0], asp: 1.6 },
  flow: { pos: [0.4, 0.55, 0.8], target: [-0.05, 0.08, 0.07], asp: 1.45 },
  drivetrain: { pos: [3.3, 2.0, 3.7], target: [-0.6, -0.15, -0.45], asp: 1.4 },
};
/**
 * FVD and FND are longer and carry the delay chamber on the drive side: look at the cut from further left and step back.
 * `dist` scales the distance, `dx` shifts the shot along the axis (m), `turn` rotates it about the vertical axis (rad).
 */
export const TYPE_CAM = {
  FAD: { dist: { cutaway: 0.92 }, dx: {}, turn: {} },
  FVD: { dist: { external: 0.94, transparent: 0.94, exploded: 1.14, flow: 1.08 }, dx: { flow: 0.1, cutaway: 0.0, exploded: -0.02 }, turn: { external: -1.25, transparent: -1.25, cutaway: -0.5, flow: -0.35 } },
  FND: { dist: { external: 1.12, transparent: 1.12, cutaway: 1.16, exploded: 1.3, flow: 1.15 }, dx: { flow: 0.0, exploded: 0.14 }, turn: { external: -1.25, transparent: -1.25, cutaway: -0.45, flow: -0.35 } },
};

const SHELL = ['housing', 'cover', 'delayChamber']; // painted parts that fade in the transparent view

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
  let labelObjs = [];
  function buildLabels() {
    for (const o of labelObjs) { o.removeFromParent(); o.element.remove(); }
    labelObjs = [];
    for (const c of componentsFor(coupling.type.id)) if (!c.context) addLabel(c);
  }
  function addLabel(c) {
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
    ['dt.motor', [-0.62, 0.34, 0], 'motor'], ['dt.coupling', [0.0, 0.33, 0.05], 'none'], ['dt.gear', [0.67, 0.34, 0], 'out'],
    ['dt.pulley', [0.75, 0.3, -1.0], 'out'], ['dt.belt', [-2.2, 0.32, -1.02], 'out'],
  ].map(([key, p, side]) => {
    const el = document.createElement('div');
    el.className = 'part-label dt';
    el.innerHTML = `<i></i><span></span>`;
    const o = new CSS2DObject(el);
    o.position.set(...p);
    Object.assign(o.userData, { key, side, x: p[0] });
    o.visible = false;
    stage.scene.add(o);
    return o;
  });
  function refreshLabelText() {
    const L = getLang();
    for (const o of labelObjs) {
      const { info: c } = coupling.parts[o.userData.id];
      o.element.querySelector('span').textContent = `${/^\d/.test(c.item) ? c.item + ' ' : ''}${c.name[L]}`;
    }
    for (const o of dtLabels) o.element.querySelector('span').textContent = t(o.userData.key, { type: `${coupling.type.id} ${coupling.type.size}` });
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
    if (camera) flyTo(camFor(mode), instant ? 0 : 1.6);
    document.body.dataset.mode = mode;
  }
  /** Camera for a mode, adapted to the coupling type and to the shape of the 3D area. */
  function camFor(mode) {
    const c = CAM[mode], tc = TYPE_CAM[coupling.type.id];
    const target = new THREE.Vector3(...c.target);
    const off = new THREE.Vector3(...c.pos).sub(target);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), tc.turn[mode] || 0);
    off.multiplyScalar((tc.dist[mode] || 1) * Math.max(1, c.asp / stage.aspect));
    target.x += tc.dx[mode] || 0;
    return { pos: target.clone().add(off).toArray(), target: target.toArray() };
  }
  /** Show another coupling type (the set has already switched). */
  function onTypeChange() {
    saved.clear();
    highlighted = null;
    buildLabels();
    refreshLabelText();
    drivetrain.setCouplingLength(coupling.type.LG);
    for (const o of dtLabels) o.position.x = o.userData.x + drivetrain.shift[o.userData.side];
    if (st.camAnim || st.mode !== 'drivetrain') flyTo(camFor(st.mode), 1.2);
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
    const cutFace = st.cut > 0.95 && st.opacity > 0.9 ? pickCutFace(hits) : null;
    if (cutFace) return cutFace;
    for (const h of hits) {
      if (!shown(h.object)) continue;
      if (h.object.userData.isCap && st.cut < 0.05) continue;
      if (st.cut > 0.05 && clipped(h.point)) continue;
      const id = h.object.userData.componentId;
      if (SHELL.includes(id) && st.opacity < 0.5) continue;
      if (id === 'chamber' && !(st.mode === 'flow' || st.mode === 'cutaway')) continue;
      return id;
    }
    return null;
  }
  /**
   * The part whose cut face lies under the pointer: a solid is cut there if, behind the point where the ray leaves the
   * open quarter, it has more back faces than front faces.
   */
  function pickCutFace(hits) {
    const { origin: o, direction: d } = raycaster.ray;
    const c = mats.cutPlanes[0].constant;
    const tY = d.y < 0 ? (c - o.y) / d.y : Infinity, tZ = d.z < 0 ? (c - o.z) / d.z : Infinity;
    const tOut = Math.min(tY, tZ);
    const y = o.y + d.y * tOut, z = o.z + d.z * tOut;
    if (!Number.isFinite(tOut) || tOut <= 0 || y < c - 1e-6 || z < c - 1e-6) return null;
    const sum = new Map();
    for (const h of hits) {
      const { componentId: id, isCap, order } = h.object.userData;
      if (clipped(h.point) || id === 'chamber' || !shown(h.object)) continue;
      if (h.distance < tOut - 1e-6) { if (!isCap) return null; continue; } // something stands in front of the cut
      const key = isCap ? h.object.parent : h.object;
      const s = sum.get(key) || { id, n: 0, order: 0 };
      s.n += isCap ? 1 : -1;
      if (isCap) s.order = order;
      sum.set(key, s);
    }
    let best = null;
    for (const s of sum.values()) if (s.n > 0 && s.order > 0 && (!best || s.order > best.order)) best = s;
    return best?.id ?? null;
  }
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

  function highlight(id) {
    for (const [mesh, mat] of saved) mesh.material = mat;
    saved.clear();
    highlighted = id;
    coupling.highlightSection(id);
    if (!id) return;
    for (const mesh of coupling.parts[id].meshes) {
      const orig = mesh.material;
      const mk = (m) => {
        const c = m.clone();
        c.clippingPlanes = m.clippingPlanes;
        c.onBeforeCompile = m.onBeforeCompile; // keeps the oil level
        c.customProgramCacheKey = m.customProgramCacheKey;
        if (c.emissive) { c.emissive = new THREE.Color(0x1f6fff); c.emissiveIntensity = 0.55; }
        return c;
      };
      mesh.material = Array.isArray(orig) ? orig.map(mk) : mk(orig);
      saved.set(mesh, orig);
    }
  }

  // ───────────── per-frame update ─────────────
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
    for (const id of SHELL) for (const mesh of coupling.parts[id]?.meshes || []) {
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
      const vis = showCoupLabels && ((id !== 'chamber' && id !== 'holes') || st.cut > 0.5) && !(id.startsWith('bearing') && st.explode < 0.5 && st.cut < 0.5)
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
  }

  /** Lift labels that would cover each other; a thin line still leads down to the part. Call before drawing. */
  const pv = new THREE.Vector3();
  function spreadLabels(w, h) {
    const list = [];
    for (const o of labelObjs) {
      if (!o.visible) continue;
      const d = o.userData, text = o.element.textContent;
      if (d.text !== text || !d.w) { d.text = text; d.w = o.element.offsetWidth; d.h = o.element.offsetHeight; }
      pv.copy(o.position).project(stage.camera);
      list.push({ o, x: (pv.x * 0.5 + 0.5) * w, y: (0.5 - pv.y * 0.5) * h, w: d.w || 120, h: d.h || 22 });
    }
    list.sort((p, q) => p.x - q.x);
    const placed = [];
    for (const l of list) {
      let y = l.y, hit;
      while ((hit = placed.find((p) => Math.abs(p.x - l.x) < (p.w + l.w) / 2 + 4 && Math.abs(p.y - y) < (p.h + l.h) / 2 + 3))) y = hit.y - (hit.h + l.h) / 2 - 3.5;
      placed.push({ ...l, y });
      const lift = l.y - y;
      l.o.center.set(0.5, 0.5 + lift / l.h);
      l.o.element.style.setProperty('--lead', `${Math.max(0, lift - l.h / 2)}px`);
    }
  }

  buildLabels();
  const api = {
    st, onTypeChange, camFor, setMode, setUserOpacity, flyTo, pick, highlight, update, refreshLabelText, spreadLabels, CAM,
    get highlighted() { return highlighted; },
    setLabels(on) { st.labels = on; },
    get drivetrainVis() { return dtVis; },
    onPick: null,
  };
  return api;
}
