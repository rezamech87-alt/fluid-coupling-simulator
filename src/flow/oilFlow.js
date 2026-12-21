import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { GEO, MODEL } from '../data/fludexData.js';
import { HOLE } from '../model/couplingBuilder.js';

/**
 * Educational oil-flow visualisation inside the toroidal working circuit (NOT a CFD result).
 *
 * Kinematics (toroidal coordinates about the circuit centre (xc, Rm), tube radius a):
 *   r = Rm − ρ·a·cos ψ,   x = xc + ρ·a·sin ψ          ψ = 0 inner radius, π/2 pump, π outer radius, 3π/2 turbine
 *   ψ̇ = c_m / (ρ·a)                                     meridional (toroidal) circulation
 *   θ follows the blade channel of the wheel the particle is in, so particles never cross blades;
 *   on crossing the parting plane they enter the nearest channel of the other wheel.
 *   In FVD and FND the pump is the housing on the drive side, so the circuit is mirrored about the parting plane.
 *   c_m ≈ 0.45 · √|ω1² − ω2²| · Rm · √(FG/0.8)          (assumed — circulation vanishes at zero slip)
 * Relative velocity (colour): w = √(c_m² + (c_u − ω_wheel·r)²), with c_u rising through the pump from
 * ω2·r_in to ω1·r_out and falling through the turbine from ω1·r_out to ω2·r_in (slip-free blade outlets).
 */

const { xc, Rm, a } = GEO;
const TAU = Math.PI * 2;
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const RAMP = [lin(0x2f6bff), lin(0x1fc46a), lin(0xffe23a), lin(0xff7a1a)]; // blue → green → yellow → orange

export function velocityColor(v, out) {
  const t = Math.min(1, Math.max(0, v)) * 3;
  const i = Math.min(2, Math.floor(t));
  return out.copy(RAMP[i]).lerp(RAMP[i + 1], t - i);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function meridionalSpeed(w1, w2, fill) {
  return 0.45 * Math.sqrt(Math.abs(w1 * w1 - w2 * w2)) * (Rm / 1000) * Math.sqrt(Math.max(0, fill) / 0.8) * Math.sign(Math.abs(w1) - Math.abs(w2));
}

/** Relative-velocity magnitude (m/s) at loop position ψ, radius fraction ρ. */
function relVelocity(psi, rho, w1, w2, cm) {
  const rIn = (Rm - rho * a) / 1000, rOut = (Rm + rho * a) / 1000;
  const r = (Rm - rho * a * Math.cos(psi)) / 1000;
  let p = ((psi % TAU) + TAU) % TAU;
  let cu, wu;
  if (p < Math.PI) { p /= Math.PI; cu = w2 * rIn + (w1 * rOut - w2 * rIn) * p; wu = cu - w1 * r; }
  else { p = (p - Math.PI) / Math.PI; cu = w1 * rOut + (w2 * rIn - w1 * rOut) * p; wu = cu - w2 * r; }
  return Math.hypot(cm, wu);
}
const V_REF = 0.32 * ((2 * Math.PI * MODEL.n_N) / 60) * ((Rm + a) / 1000); // ≈ 9.7 m/s colour scale

export function createOilFlow({ M, CAP, seed = 7 }) {
  const group = new THREE.Group();
  group.name = 'oilFlow';
  let cpl = null;   // active coupling
  let mir = 1;      // +1: pump on the output side of the parting plane (FAD), −1: on the drive side (FVD, FND)
  const blades = { p: GEO.pumpBlades, t: GEO.turbineBlades, offP: 0, offT: 0 };
  const WHEEL_OFFSET = THREE.MathUtils.degToRad(3); // blades of wheel 105 are drawn 3° ahead

  // ───────────────────────── particles ─────────────────────────
  const N = 5200;
  const R = rng(seed);
  const psi = new Float32Array(N), rho = new Float32Array(N), frac = new Float32Array(N);
  const chan = new Int32Array(N), side = new Int8Array(N), jitter = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    psi[i] = R() * TAU;
    rho[i] = 0.3 + 0.6 * Math.sqrt(R());
    frac[i] = 0.2 + 0.6 * R();
    chan[i] = Math.floor(R() * 360);
    side[i] = Math.sin(psi[i]) > 0 ? 1 : -1;
    jitter[i] = R();
  }
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), alpha = new Float32Array(N);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(xc, 0, 0), Rm + a + 10);
  const pMat = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 4.2 }, uScale: { value: 600 } },
    vertexShader: /* glsl */`
      attribute float aAlpha; attribute vec3 color;
      uniform float uSize; uniform float uScale;
      varying vec3 vColor; varying float vAlpha;
      #include <clipping_planes_pars_vertex>
      void main() {
        vColor = color; vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aAlpha > 0.0 ? uSize * 0.001 * uScale / -mvPosition.z : 0.0;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vAlpha;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        vec3 col = vColor * (0.75 + 0.6 * smoothstep(0.35, 0.0, length(c - vec2(-0.12, -0.12))));
        gl_FragColor = vec4(col, core * vAlpha);
      }`,
    transparent: true, depthWrite: false, clipping: true,
  });
  // particles share the cutaway planes: oil in the removed quadrant is cut away with the housing
  pMat.clippingPlanes = M.oil.clippingPlanes;
  pMat.clipIntersection = true;
  const points = new THREE.Points(pg, pMat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  group.add(points);

  // ───────────────────────── streamlines ─────────────────────────
  const slGroup = new THREE.Group();
  group.add(slGroup);
  const slMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */`
      attribute vec3 color; varying vec3 vColor; varying vec2 vUv;
      #include <clipping_planes_pars_vertex>
      void main() {
        vColor = color; vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uOpacity; varying vec3 vColor; varying vec2 vUv;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float d = fract(vUv.x * 14.0 - uTime);
        float dash = smoothstep(0.0, 0.08, d) * smoothstep(0.75, 0.55, d);
        float a = uOpacity * (0.28 + 0.72 * dash);
        gl_FragColor = vec4(vColor * (0.7 + 0.8 * dash), a);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
  });
  slMat.clippingPlanes = M.oil.clippingPlanes; // like the particles: nothing floats in the removed quarter
  slMat.clipIntersection = true;
  let slKey = '';
  function buildStreamlines(w1, w2, cm) {
    for (const m of slGroup.children) m.geometry.dispose();
    slGroup.clear();
    if (Math.abs(cm) < 0.02) return;
    const wm = (w1 + w2) / 2;
    const tmpC = new THREE.Color();
    const rhos = [0.42, 0.62, 0.8];
    const nLines = 7;
    for (const r0 of rhos) {
      for (let k = 0; k < nLines; k++) {
        const th0 = (k / nLines) * TAU + r0 * 2.1;
        const pts = [], cols = [];
        let th = th0;
        const steps = 220;
        const dpsi = (TAU * 1.0) / steps;
        for (let s = 0; s <= steps; s++) {
          const ps = s * dpsi;
          const rr = Rm - r0 * a * Math.cos(ps), xx = xc + mir * r0 * a * Math.sin(ps);
          pts.push(new THREE.Vector3(xx, rr * Math.cos(th), rr * Math.sin(th)));
          velocityColor(relVelocity(ps, r0, w1, w2, cm) / V_REF, tmpC);
          cols.push(tmpC.r, tmpC.g, tmpC.b);
          // frame rotating with the mean wheel speed: pump side leads, turbine side lags
          const wLocal = Math.sin(ps) > 0 ? w1 : w2;
          th += ((wLocal - wm) * r0 * (a / 1000) / Math.abs(cm)) * dpsi;
        }
        const curve = new THREE.CatmullRomCurve3(pts, false);
        const tg = new THREE.TubeGeometry(curve, steps, 1.3, 5, false);
        // per-vertex colours along the tube (segments+1 rings × radialSegments+1)
        const ring = 6;
        const c = new Float32Array(tg.attributes.position.count * 3);
        for (let s = 0; s <= steps; s++) for (let j = 0; j < ring; j++) {
          const vi = s * ring + j;
          c[vi * 3] = cols[s * 3]; c[vi * 3 + 1] = cols[s * 3 + 1]; c[vi * 3 + 2] = cols[s * 3 + 2];
        }
        tg.setAttribute('color', new THREE.BufferAttribute(c, 3));
        const m = new THREE.Mesh(tg, slMat);
        m.renderOrder = 4;
        slGroup.add(m);
      }
    }
  }

  // ───────────────────────── direction arrows + stage markers (meridional plane θ = 12°, in the cut) ─────────────────────────
  const arrows = new THREE.Group();
  group.add(arrows);
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x16212b, transparent: true, opacity: 0, depthWrite: false });
  const arrowGeo = new THREE.ConeGeometry(5.5, 15, 16);
  const loopMat = new THREE.MeshBasicMaterial({ color: 0x16212b, transparent: true, opacity: 0, depthWrite: false });
  const PLANE = THREE.MathUtils.degToRad(12); // just inside the removed quadrant, next to the θ = 0 section face
  const loopPts = [];
  for (let i = 0; i <= 96; i++) {
    const ps = (i / 96) * TAU, rr = Rm - 0.62 * a * Math.cos(ps), xx = xc + 0.62 * a * Math.sin(ps);
    loopPts.push(new THREE.Vector3(xx, rr * Math.cos(PLANE), rr * Math.sin(PLANE)));
  }
  const loop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts, true), 96, 1.1, 6, true), loopMat);
  loop.renderOrder = 5;
  arrows.add(loop);
  const arrowMeshes = [];
  for (let k = 0; k < 8; k++) {
    const ps = (k / 8) * TAU + 0.25;
    const m = new THREE.Mesh(arrowGeo, arrowMat);
    const rr = Rm - 0.62 * a * Math.cos(ps), xx = xc + 0.62 * a * Math.sin(ps);
    m.position.set(xx, rr * Math.cos(PLANE), rr * Math.sin(PLANE));
    const tang = new THREE.Vector3(Math.cos(ps), Math.sin(ps) * Math.cos(PLANE), Math.sin(ps) * Math.sin(PLANE)).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
    m.userData.base = m.quaternion.clone();
    m.renderOrder = 5;
    arrows.add(m);
    arrowMeshes.push(m);
  }
  const STAGES = [0.16, 0.5, 1.0, 1.5, 1.86];
  const markers = STAGES.map((f, i) => {
    const ps = f * Math.PI;
    const el = document.createElement('div');
    el.className = 'flow-marker';
    el.innerHTML = `<b>${i + 1}</b><span></span>`;
    el.dataset.side = Math.abs(Math.sin(ps)) < 0.2 ? 'top' : Math.sin(ps) > 0 ? 'pump' : 'turbine';
    const o = new CSS2DObject(el);
    const rr = Rm - 0.95 * a * Math.cos(ps) + (i === 2 ? 14 : 0), xx = xc + 1.18 * a * Math.sin(ps);
    o.position.set(xx, rr * Math.cos(PLANE), rr * Math.sin(PLANE));
    o.visible = false;
    arrows.add(o);
    return o;
  });

  /** Anchor each label away from the circuit: right half to the right, left half to the left, outer step above. */
  function placeMarkers() {
    for (const o of markers) {
      const side = o.element.dataset.side;
      const right = (side === 'pump') === (mir > 0);
      if (side === 'top') o.center.set(0.5, 1.15);
      else if (right) o.center.set(-0.04, 0.5);
      else o.center.set(1.04, 0.5);
      o.element.classList.toggle('left', side !== 'top' && !right);
    }
  }

  // ───────────────────────── oil on the two cut faces ─────────────────────────
  // Without it the metal blades behind the cut would hide the filled circuit.
  const sectionMat = new THREE.MeshBasicMaterial({ color: 0xe8940c, transparent: true, opacity: 0, depthWrite: false });
  const sections = new THREE.Group();
  for (const lying of [false, true]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(a * 0.985, 48), sectionMat);
    m.position.set(xc, lying ? 0.4 : Rm, lying ? Rm : 0.4);
    if (lying) m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    sections.add(m);
  }
  group.add(sections);

  // ───────────────────────── oil body: pooled level at standstill / full circuit when running ─────────────────────────
  const oilUniforms = { uLevel: { value: 1e3 }, uRin: { value: 0 } };
  const delayUniforms = { uLevel: { value: 1e3 }, uRin: { value: 0 } }; // oil waiting in the delay chamber
  const cutToLevel = (mat, uni) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uLevel = uni.uLevel;
      sh.uniforms.uRin = uni.uRin;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;\nvarying vec2 vYZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;\nvYZ = position.yz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY;\nvarying vec2 vYZ;\nuniform float uLevel;\nuniform float uRin;')
        .replace('void main() {', 'void main() {\n  if (vWY > uLevel || length(vYZ) < uRin) discard;');
    };
    mat.customProgramCacheKey = () => 'oil-level';
    mat.needsUpdate = true;
  };
  for (const mat of [M.oil, CAP.oil, sectionMat]) cutToLevel(mat, oilUniforms);
  for (const mat of [M.oilDelay, M.oilDelaySection]) cutToLevel(mat, delayUniforms);

  /** Share of an annulus (radii ri … ro, axis horizontal) that lies below height h; and its inverse. */
  const segment = (R, h) => { const c = Math.max(-1, Math.min(1, h / R)); return R * R * (Math.PI - Math.acos(c) + c * Math.sqrt(1 - c * c)); };
  function annulusLevel(ri, ro, share) {
    let lo = -ro, hi = ro;
    for (let i = 0; i < 24; i++) {
      const h = (lo + hi) / 2;
      if ((segment(ro, h) - segment(ri, h)) / (Math.PI * (ro * ro - ri * ri)) < share) lo = h; else hi = h;
    }
    return (lo + hi) / 2;
  }

  // drops on their way through the return holes (drawn on top, because the holes lie inside the casting)
  const ND = 96;
  const dropS = new Float32Array(ND).map(() => R());
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3).setUsage(THREE.DynamicDrawUsage));
  dg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ND * 3), 3));
  dg.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(ND), 1).setUsage(THREE.DynamicDrawUsage));
  const dropCol = lin(0xf09a12);
  for (let i = 0; i < ND; i++) dg.attributes.color.setXYZ(i, dropCol.r, dropCol.g, dropCol.b);
  const drops = new THREE.Points(dg, pMat.clone());
  drops.material.depthTest = false;
  drops.material.clippingPlanes = M.oil.clippingPlanes;
  drops.material.uniforms.uSize.value = 5.5;
  drops.frustumCulled = false;
  drops.renderOrder = 6;
  group.add(drops);

  /** Attach the flow to a coupling. Call after every type change. */
  function setCoupling(c) {
    cpl = c;
    const ty = c.type;
    mir = ty.outer === 'pump' ? -1 : 1;
    c.root.add(group);
    group.scale.setScalar(ty.k);
    group.position.x = ty.coreX;
    Object.assign(blades, mir > 0
      ? { p: GEO.pumpBlades, t: GEO.turbineBlades, offP: WHEEL_OFFSET, offT: 0 }
      : { p: GEO.turbineBlades, t: GEO.pumpBlades, offP: 0, offT: WHEEL_OFFSET });
    arrows.scale.x = mir;
    arrows.position.x = mir < 0 ? 2 * xc : 0;
    placeMarkers();
    slKey = '';
    resetSpray();
  }

  // fill fraction of the torus below height h (mm) → tabulated, inverted at run time
  const levelTable = (() => {
    const H = [], F = [];
    const nh = 80, rs = 60, ts = 90;
    let total = 0;
    const samples = [];
    for (let i = 0; i < rs; i++) for (let j = 0; j < ts; j++) {
      const rr = ((i + 0.5) / rs) * a, ph = ((j + 0.5) / ts) * TAU;
      const rad = Rm + rr * Math.cos(ph);
      const w = rr * rad; // area × circumference weighting
      samples.push([rad, w]);
      total += w;
    }
    for (let k = 0; k <= nh; k++) {
      const h = -(Rm + a) + (2 * (Rm + a) * k) / nh;
      // fraction of each ring (radius rad) below y = h: angle where rad·cosφ < h
      let s = 0;
      for (const [rad, w] of samples) {
        const c = Math.max(-1, Math.min(1, h / rad));
        s += w * (1 - Math.acos(c) / Math.PI);
      }
      H.push(h); F.push(s / total);
    }
    return { H, F };
  })();
  function poolLevel(fill) {
    const { H, F } = levelTable;
    for (let k = 1; k < F.length; k++) if (F[k] >= fill) {
      const t = (fill - F[k - 1]) / Math.max(1e-6, F[k] - F[k - 1]);
      return H[k - 1] + t * (H[k] - H[k - 1]);
    }
    return H[H.length - 1];
  }

  // ───────────────────────── oil spray from a released fusible plug ─────────────────────────
  const NS = 360;
  const sprayPos = new Float32Array(NS * 3), sprayVel = new Float32Array(NS * 3), sprayLife = new Float32Array(NS);
  const sprayAlpha = new Float32Array(NS), sprayCol = new Float32Array(NS * 3);
  const amber = lin(0xffa21f);
  for (let i = 0; i < NS; i++) { sprayCol[i * 3] = amber.r; sprayCol[i * 3 + 1] = amber.g; sprayCol[i * 3 + 2] = amber.b; sprayLife[i] = -1; }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('color', new THREE.BufferAttribute(sprayCol, 3));
  sg.setAttribute('aAlpha', new THREE.BufferAttribute(sprayAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const spray = new THREE.Points(sg, pMat.clone());
  spray.material.uniforms.uSize.value = 7;
  spray.frustumCulled = false;
  spray.renderOrder = 6;
  const sceneSpray = new THREE.Group(); // world space (metres)
  sceneSpray.add(spray);
  let sprayNext = 0;
  const plugWorld = new THREE.Vector3(), plugDir = new THREE.Vector3(), tang = new THREE.Vector3(), axis = new THREE.Vector3(1, 0, 0);

  // ───────────────────────── update ─────────────────────────
  const state = { mode: 'amber', showParticles: true, showStreamlines: false, showArrows: false, slOpacity: 0, arrowOpacity: 0, particleOpacity: 0 };
  const tmpC = new THREE.Color();
  const amberA = lin(0xffb03a), amberB = lin(0xc96a0a);
  let dashT = 0, pulseT = 0;

  /**
   * @param dt      real frame time (s)
   * @param vis     visual time scale for rotation/circulation (stroboscopic slow-down)
   * @param sim     { w1, w2, fill, temp, plugMelted }
   * @param thP/thT current visual rotor angles (rad)
   */
  function update(dt, vis, sim, thP0, thT0) {
    const { w1, w2, fill } = sim;
    const thP = thP0 + blades.offP, thT = thT0 + blades.offT;
    const cm = meridionalSpeed(w1, w2, fill);
    const run = THREE.MathUtils.smoothstep(Math.max(Math.abs(w1), Math.abs(w2)), 3, 25);
    const pitchP = TAU / blades.p, pitchT = TAU / blades.t;
    const velocity = state.mode === 'velocity';
    const nVisible = Math.floor(N * Math.min(1, Math.max(0, fill) / 0.8));
    const targetPA = state.showParticles ? (velocity ? 1 : 0.95) * Math.min(1, run * 1.2) : 0;
    state.particleOpacity += (targetPA - state.particleOpacity) * Math.min(1, dt * 4);
    const pa = state.particleOpacity;

    for (let i = 0; i < N; i++) {
      const r0 = rho[i];
      const dps = ((cm / ((r0 * a) / 1000)) * vis) * dt;
      const p0 = psi[i];
      let p1 = p0 + dps;
      p1 = ((p1 % TAU) + TAU) % TAU;
      psi[i] = p1;
      const s1 = Math.sin(p1) > 0 ? 1 : -1;
      if (s1 !== side[i]) {
        // entering the other wheel: choose its channel nearest to the current angle
        const thOld = side[i] > 0 ? thP + (chan[i] + frac[i]) * pitchP : thT + (chan[i] + frac[i]) * pitchT;
        if (s1 > 0) chan[i] = Math.round((thOld - thP) / pitchP - frac[i]);
        else chan[i] = Math.round((thOld - thT) / pitchT - frac[i]);
        side[i] = s1;
      }
      const th = s1 > 0 ? thP + (chan[i] + frac[i]) * pitchP : thT + (chan[i] + frac[i]) * pitchT;
      const rr = Rm - r0 * a * Math.cos(p1), xx = xc + mir * r0 * a * Math.sin(p1);
      pos[i * 3] = xx; pos[i * 3 + 1] = rr * Math.cos(th); pos[i * 3 + 2] = rr * Math.sin(th);
      if (velocity) velocityColor(relVelocity(p1, r0, w1, w2, cm) / V_REF, tmpC);
      else tmpC.copy(amberA).lerp(amberB, jitter[i] * 0.8 + 0.2 * Math.sin(p1));
      col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
      alpha[i] = i < nVisible ? pa * (0.55 + 0.45 * jitter[i]) : 0;
    }
    pg.attributes.position.needsUpdate = true;
    pg.attributes.color.needsUpdate = true;
    pg.attributes.aAlpha.needsUpdate = true;
    pMat.uniforms.uSize.value = velocity ? 4.6 : 3.8;

    // streamlines (rebuilt when the slip state changes noticeably)
    const slTarget = state.showStreamlines && Math.abs(cm) > 0.05 ? 1 : 0;
    state.slOpacity += (slTarget - state.slOpacity) * Math.min(1, dt * 3);
    slMat.uniforms.uOpacity.value = state.slOpacity * 0.95;
    slGroup.visible = state.slOpacity > 0.01;
    if (slGroup.visible) {
      const s = w1 > 1 ? (w1 - w2) / w1 : 1;
      const key = `${Math.round(s * 60)}|${Math.round(fill * 10)}|${Math.round(Math.log10(Math.abs(w1) + 1) * 4)}`;
      if (key !== slKey) { slKey = key; buildStreamlines(w1, w2, cm); }
      slGroup.rotation.x = (thP0 + thT0) / 2;
      dashT += dt * Math.min(3, Math.abs(cm) * vis * 25 + 0.15);
      slMat.uniforms.uTime.value = dashT;
    }

    // arrows / stage markers
    const arTarget = state.showArrows ? (Math.abs(cm) > 0.05 ? 1 : 0.35) : 0;
    state.arrowOpacity += (arTarget - state.arrowOpacity) * Math.min(1, dt * 3);
    arrowMat.opacity = state.arrowOpacity * 0.95;
    loopMat.opacity = state.arrowOpacity * 0.45;
    arrows.visible = state.arrowOpacity > 0.01;
    for (const m of markers) m.visible = arrows.visible && state.arrowOpacity > 0.3;
    // pulse arrows along the loop
    pulseT += dt;
    const pulse = pulseT * 1.5;
    arrowMeshes.forEach((m, k) => m.scale.setScalar(1 + 0.18 * Math.max(0, Math.sin(pulse - k * 0.8))));
    if (cm < 0) arrowMeshes.forEach((m) => m.quaternion.copy(m.userData.base).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)));
    else arrowMeshes.forEach((m) => m.quaternion.copy(m.userData.base));

    // oil body
    const pool = poolLevel(Math.min(0.98, Math.max(0, fill)));
    oilUniforms.uLevel.value = THREE.MathUtils.lerp((pool * cpl.type.k) / 1000, 1, run);
    cpl.oilMesh.visible = state.mode === 'amber' && fill > 0.01;
    M.oil.opacity = THREE.MathUtils.lerp(0.62, 0.45, run) * (state.showParticles ? 1 : 1.2);
    const cutOpen = Math.abs(M.oil.clippingPlanes[0].constant) < 0.004;
    sectionMat.opacity = state.mode === 'amber' && cutOpen ? 0.7 * THREE.MathUtils.lerp(1, Math.min(1, Math.max(0, fill) / 0.8), run) : 0;
    sections.visible = sectionMat.opacity > 0.01 && fill > 0.01;

    updateDelay(dt, vis, sim, mir < 0 ? thP0 : thT0);
    // spray from the fusible plug
    updateSpray(dt, sim);
    return { cm };
  }

  /** Oil in the delay chamber: pooled at standstill, thrown to the outside as a ring while the housing turns. */
  function updateDelay(dt, vis, sim, thOuter) {
    const d = cpl.delayOil;
    drops.visible = false;
    if (!d) return;
    const wOuter = Math.abs(mir < 0 ? sim.w1 : sim.w2);
    const spinUp = THREE.MathUtils.smoothstep(wOuter, 3, 25);
    // the full charge fills about 80 % of the chamber; a thin film stays behind (catalogue p. 13/8)
    const share = (0.05 + 0.75 * sim.q) * Math.min(1, sim.fillTotal / 0.3);
    const rRing = Math.sqrt(d.ro ** 2 - share * (d.ro ** 2 - d.ri ** 2));
    const rin = THREE.MathUtils.lerp(d.ri, rRing, spinUp);
    delayUniforms.uRin.value = rin;
    delayUniforms.uLevel.value = THREE.MathUtils.lerp(annulusLevel(d.ri, d.ro, share) / 1000, 1, spinUp);
    d.oil.visible = share > 0.01;
    d.section.visible = d.oil.visible && !!d.section.userData.on;
    d.surf.visible = d.oil.visible && spinUp > 0.95;
    d.surf.scale.set(1, rin, rin);

    const outflow = sim.q > 0.002 && sim.q < 0.9999 && spinUp > 0.5 && state.showParticles ? Math.sqrt(sim.q) : 0;
    if (!outflow || !(d.section.userData.on || M.paint.opacity < 0.5)) return; // hidden behind a closed housing
    drops.visible = true;
    const p = dg.attributes.position, al = dg.attributes.aAlpha, n = cpl.type.holes;
    for (let i = 0; i < ND; i++) {
      dropS[i] = (dropS[i] + dt * 0.55 * (0.4 + 0.6 * outflow) * (0.8 + 0.4 * jitter[i])) % 1;
      // cutaway: the drops run through the two holes shown in the cut faces
      const f = dropS[i], th = d.section.userData.on ? (i % 2) * Math.PI / 2 : thOuter + (TAU * (i % n)) / n + THREE.MathUtils.degToRad(8);
      const x = HOLE.from[0] + (HOLE.to[0] - HOLE.from[0]) * f, rr = HOLE.from[1] + (HOLE.to[1] - HOLE.from[1]) * f + (jitter[i] - 0.5) * 3;
      p.setXYZ(i, x, rr * Math.cos(th), rr * Math.sin(th));
      al.setX(i, Math.sin(Math.PI * f) ** 0.5 * 0.95);
    }
    p.needsUpdate = al.needsUpdate = true;
  }

  function updateSpray(dt, sim) {
    const active = sim.plugMelted && sim.fill > 0.015;
    if (active) {
      const { k, coreX, outer } = cpl.type;
      const spinGroup = cpl.parts.fusePlug.spins[outer], wOuter = outer === 'pump' ? sim.w1 : sim.w2;
      spinGroup.updateWorldMatrix(true, false);
      plugWorld.set(118 * k + coreX, 236 * k, 0).applyMatrix4(spinGroup.matrixWorld);
      plugDir.set(0, plugWorld.y, plugWorld.z).normalize();
      tang.crossVectors(axis, plugDir).multiplyScalar(Math.sign(wOuter || 1));
      const rate = 260 * Math.min(1, sim.fill * 3);
      sprayNext += rate * dt;
      while (sprayNext > 1) {
        sprayNext -= 1;
        const i = sprayFree();
        if (i < 0) break;
        const sp = 2.0 + R() * 2.5;
        sprayPos[i * 3] = plugWorld.x + (R() - 0.5) * 0.004; sprayPos[i * 3 + 1] = plugWorld.y; sprayPos[i * 3 + 2] = plugWorld.z;
        sprayVel[i * 3] = (R() - 0.5) * 0.6;
        sprayVel[i * 3 + 1] = plugDir.y * sp + tang.y * wOuter * 0.236 * 0.12;
        sprayVel[i * 3 + 2] = plugDir.z * sp + tang.z * wOuter * 0.236 * 0.12;
        sprayLife[i] = 1.2 + R() * 0.6;
      }
    }
    let any = false;
    for (let i = 0; i < NS; i++) {
      if (sprayLife[i] <= 0) { sprayAlpha[i] = 0; continue; }
      any = true;
      sprayLife[i] -= dt;
      sprayVel[i * 3 + 1] -= 9.81 * dt;
      sprayPos[i * 3] += sprayVel[i * 3] * dt;
      sprayPos[i * 3 + 1] += sprayVel[i * 3 + 1] * dt;
      sprayPos[i * 3 + 2] += sprayVel[i * 3 + 2] * dt;
      if (sprayPos[i * 3 + 1] < -0.49) { sprayPos[i * 3 + 1] = -0.49; sprayVel[i * 3 + 1] *= -0.1; sprayVel[i * 3] *= 0.3; sprayVel[i * 3 + 2] *= 0.3; }
      sprayAlpha[i] = Math.min(1, sprayLife[i]) * 0.9;
    }
    spray.visible = any;
    sg.attributes.position.needsUpdate = true;
    sg.attributes.aAlpha.needsUpdate = true;
  }
  let sprayCursor = 0;
  function sprayFree() {
    for (let k = 0; k < NS; k++) {
      const i = (sprayCursor + k) % NS;
      if (sprayLife[i] <= 0) { sprayCursor = i + 1; return i; }
    }
    return -1;
  }
  function resetSpray() { sprayLife.fill(-1); }

  function setScale(px) {
    pMat.uniforms.uScale.value = px;
    spray.material.uniforms.uScale.value = px;
    drops.material.uniforms.uScale.value = px;
  }

  /**
   * Keep the stage labels inside the 3D area and clear of the overlays on it (type plate, legend, plug inset, info card).
   * Call after the label renderer has placed them. Uses the CSS `translate` property, which the label renderer's inline
   * `transform` does not overwrite.
   */
  function keepMarkersClear(host, obstacles) {
    const H = host.getBoundingClientRect(), gap = 6, mid = H.left + H.width / 2;
    const boxes = obstacles.map((o) => o?.getBoundingClientRect()).filter((b) => b && b.width > 0 && b.height > 0);
    for (const m of markers) {
      const el = m.element;
      if (!m.visible || !el.isConnected || el.style.display === 'none') continue;
      const oldX = el._dx || 0, oldY = el._dy || 0;
      const r = el.getBoundingClientRect();
      const left = r.left - oldX, right = r.right - oldX, top = r.top - oldY, bottom = r.bottom - oldY;
      let dx = 0;
      const dy = Math.max(0, H.top + gap - top) - Math.max(0, bottom - (H.bottom - gap));
      for (const b of boxes) {
        if (bottom + dy <= b.top || top + dy >= b.bottom || right <= b.left || left >= b.right) continue;
        if (b.left + b.width / 2 < mid) dx = Math.max(dx, b.right + gap - left);
        else dx = Math.min(dx, b.left - gap - right);
      }
      if (right + dx > H.right - gap) dx = H.right - gap - right;
      if (left + dx < H.left + gap) dx = H.left + gap - left;
      if (Math.abs(dx - oldX) > 0.5 || Math.abs(dy - oldY) > 0.5) {
        el._dx = dx; el._dy = dy;
        el.style.translate = dx || dy ? `${dx.toFixed(1)}px ${dy.toFixed(1)}px` : '';
      }
    }
  }

  return { group, sceneSpray, state, setCoupling, update, markers, setScale, resetSpray, keepMarkersClear };
}
