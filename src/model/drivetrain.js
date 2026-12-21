import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLOOR_Y } from '../scene/stage.js';

/**
 * Generic drivetrain context (all dimensions approximated, no manufacturer data):
 * IEC 225M-size TEFC motor → fluid coupling → bevel-helical gear unit (assumed i = 25) → belt-conveyor drive pulley.
 * The drawing dimensions suit the 299 mm FAD; `setCouplingLength` moves motor and gear side apart for longer types.
 * World units: metres. Coupling axis = X axis at y = 0; motor feet at y = −0.225 (shaft height 225 mm).
 */
export const GEAR_RATIO = 25;
const PULLEY_R = 0.32;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function cylX(r, x0, x1, seg = 48) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}
function cylZ(r, z0, z1, seg = 48) {
  const g = new THREE.CylinderGeometry(r, r, z1 - z0, seg);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, (z0 + z1) / 2);
  return g;
}
function box(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}
function mesh(geo, mat, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

/** Perforated guard / fan-grille alpha pattern. */
function perforation(holes = 18) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#000';
  const step = 256 / holes;
  for (let i = 0; i < holes; i++) for (let j = 0; j < holes; j++) {
    g.beginPath();
    g.arc((i + 0.5 + (j % 2) * 0.5) * step, (j + 0.5) * step, step * 0.33, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildDrivetrain(Min) {
  // own material copies (never clipped, can fade independently of the coupling)
  const M = { ...Min };
  for (const k of ['shaftCtx', 'castIronMachined', 'brass', 'zinc', 'blackOxide', 'rubber']) {
    M[k] = Min[k].clone();
    M[k].clippingPlanes = null;
  }
  const root = new THREE.Group();
  root.name = 'drivetrain';
  const rot = { motor: [], output: [], pulley: [] };

  // ───────────── base frame (welded channel sections) ─────────────
  const frame = new THREE.Group();
  const fy = FLOOR_Y;
  const beams = [
    box(2.25, 0.14, 0.1, -0.05, -0.29, 0.24), box(2.25, 0.14, 0.1, -0.05, -0.29, -0.24),
    box(0.1, 0.14, 0.58, -1.12, -0.29, 0), box(0.1, 0.14, 0.58, 1.02, -0.29, 0),
    box(0.1, 0.14, 0.58, -0.25, -0.29, 0), box(0.1, 0.14, 0.58, 0.32, -0.29, 0),
  ];
  frame.add(mesh(mergeGeometries(beams), M.frameSteel));
  // pedestals to floor
  const legs = [];
  for (const x of [-1.1, -0.25, 0.32, 1.0]) for (const z of [0.24, -0.24]) legs.push(box(0.12, -0.36 - fy, 0.12, x, (fy + -0.36) / 2, z));
  frame.add(mesh(mergeGeometries(legs), M.frameSteel));
  // motor & gear unit mounting plates
  frame.add(mesh(box(0.86, 0.02, 0.5, -0.66, -0.215 - 0.005 - 0.01, 0), M.frameSteel));
  root.add(frame);

  // ───────────── motor: IEC 225M-size TEFC (approximate envelope) ─────────────
  const motor = new THREE.Group();
  const mx0 = -1.12, mx1 = -0.19; // NDE cowl end … DE flange
  const bodyR = 0.19;
  motor.add(mesh(cylX(bodyR, -0.98, -0.3, 64), M.motorPaint));
  // cooling fins
  const finGeo = new THREE.BoxGeometry(0.66, 0.035, 0.008);
  finGeo.translate(-0.64, bodyR + 0.012, 0);
  const fins = new THREE.InstancedMesh(finGeo, M.motorPaint, 28);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const m4 = new THREE.Matrix4().makeRotationX(a);
    fins.setMatrixAt(i, m4);
  }
  fins.castShadow = true;
  motor.add(fins);
  // end shields
  const shieldDE = new THREE.LatheGeometry([new THREE.Vector2(0.04, 0), new THREE.Vector2(0.075, 0.0), new THREE.Vector2(0.09, 0.03),
    new THREE.Vector2(0.19, 0.06), new THREE.Vector2(0.215, 0.09), new THREE.Vector2(0.215, 0.11)], 64);
  shieldDE.rotateZ(Math.PI / 2);
  shieldDE.translate(-0.19, 0, 0);
  motor.add(mesh(shieldDE, M.motorPaint));
  motor.add(mesh(cylX(0.215, -0.32, -0.29, 64), M.motorPaint));
  motor.add(mesh(cylX(0.215, -1.0, -0.97, 64), M.motorPaint));
  motor.add(mesh(cylX(0.09, -0.215, -0.17, 48), M.motorPaint));
  // fan cowl with perforated grille + visible fan
  motor.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.13, 64, 1, true).rotateZ(-Math.PI / 2).translate(-1.065, 0, 0), M.motorPaint));
  const grilleMat = M.fanGrille.clone();
  const perf = perforation(22);
  grilleMat.alphaMap = perf;
  grilleMat.alphaTest = 0.5;
  grilleMat.side = THREE.DoubleSide;
  const grille = mesh(new THREE.CircleGeometry(0.2, 64).rotateY(-Math.PI / 2).translate(mx0 + 0.001, 0, 0), grilleMat);
  motor.add(grille);
  const fan = new THREE.Group();
  const fanBlades = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.BoxGeometry(0.01, 0.15, 0.04);
    b.translate(0, 0.1, 0);
    b.applyMatrix4(new THREE.Matrix4().makeRotationX((i / 9) * Math.PI * 2));
    fanBlades.push(b);
  }
  fan.add(mesh(mergeGeometries([...fanBlades, cylX(0.05, -0.02, 0.02)]), M.fanGrille));
  fan.position.x = mx0 + 0.06;
  motor.add(fan);
  rot.motor.push(fan);
  // feet
  for (const x of [-0.86, -0.42]) for (const z of [0.17, -0.17]) motor.add(mesh(box(0.1, 0.06, 0.09, x, -0.196, z), M.motorPaint));
  motor.add(mesh(box(0.56, 0.05, 0.3, -0.64, -0.17, 0), M.motorPaint));
  // terminal box, eyebolt, nameplate (blank)
  motor.add(mesh(new RoundedBoxGeometry(0.2, 0.12, 0.22, 3, 0.012).translate(-0.6, bodyR + 0.1, 0), M.motorPaint));
  motor.add(mesh(new THREE.TorusGeometry(0.03, 0.008, 12, 24).translate(-0.4, bodyR + 0.12, 0), M.zinc));
  motor.add(mesh(box(0.16, 0.08, 0.004, -0.66, 0.02, bodyR + 0.03), M.nameplate, { cast: false }));
  motor.position.y = 0;
  root.add(motor);

  // ───────────── gear unit: bevel-helical, generic ─────────────
  const gear = new THREE.Group();
  const gx = 0.67;
  gear.add(mesh(new RoundedBoxGeometry(0.62, 0.58, 0.52, 4, 0.04).translate(gx, -0.06, 0), M.gearPaint));
  gear.add(mesh(new RoundedBoxGeometry(0.42, 0.06, 0.62, 2, 0.015).translate(gx, -0.37, 0), M.gearPaint));
  gear.add(mesh(new RoundedBoxGeometry(0.66, 0.04, 0.56, 2, 0.012).translate(gx, 0.035, 0), M.gearPaint));
  // ribs
  const ribs = [];
  for (const x of [gx - 0.2, gx, gx + 0.2]) ribs.push(box(0.025, 0.42, 0.56, x, -0.1, 0));
  gear.add(mesh(mergeGeometries(ribs), M.gearPaint));
  // input bearing cover / seal housing
  gear.add(mesh(cylX(0.11, 0.33, 0.36, 48), M.gearPaint));
  gear.add(mesh(cylX(0.07, 0.315, 0.33, 48), M.castIronMachined));
  // output shaft side (towards conveyor, −Z)
  gear.add(mesh(cylZ(0.15, -0.3, -0.26, 48).translate(gx + 0.08, -0.15, 0), M.gearPaint));
  gear.add(mesh(cylZ(0.15, 0.26, 0.3, 48).translate(gx + 0.08, -0.15, 0), M.gearPaint));
  // breather, oil sight glass, lifting lugs
  gear.add(mesh(cylX(0.012, 0, 0.05).rotateZ(Math.PI / 2).translate(gx - 0.15, 0.25, 0.1), M.brass));
  gear.add(mesh(new THREE.CircleGeometry(0.025, 24).translate(gx - 0.2, -0.18, 0.2605), new THREE.MeshStandardMaterial({ color: 0xffb02a, emissive: 0x442200, roughness: 0.2 })));
  for (const z of [0.21, -0.21]) gear.add(mesh(new THREE.TorusGeometry(0.035, 0.012, 10, 24, Math.PI).translate(gx + 0.2, 0.06, z), M.gearPaint));
  // pedestal
  gear.add(mesh(box(0.5, 0.06, 0.6, gx, -0.33, 0), M.frameSteel));

  // output shaft + drive pulley
  const pulleyGroup = new THREE.Group();
  pulleyGroup.position.set(gx + 0.08, -0.15, 0);
  const pz = -1.02;
  const outShaft = mesh(cylZ(0.055, pz - 0.6, -0.26, 40), M.shaftCtx);
  pulleyGroup.add(outShaft);
  const pulley = new THREE.Group();
  const shell = mesh(cylZ(PULLEY_R, pz - 0.48, pz + 0.48, 64), M.idler);
  pulley.add(shell);
  pulley.add(mesh(cylZ(PULLEY_R + 0.012, pz - 0.48, pz - 0.44, 64), M.frameSteel));
  pulley.add(mesh(cylZ(PULLEY_R + 0.012, pz + 0.44, pz + 0.48, 64), M.frameSteel));
  // lagging grooves (dark strips) make rotation visible
  const grooves = [];
  for (let i = 0; i < 16; i++) {
    const b = new THREE.BoxGeometry(0.012, 0.004, 0.88);
    b.translate(0, PULLEY_R + 0.001, pz);
    b.applyMatrix4(new THREE.Matrix4().makeRotationZ((i / 16) * Math.PI * 2));
    grooves.push(b);
  }
  pulley.add(mesh(mergeGeometries(grooves), M.rubber, { cast: false }));
  pulleyGroup.add(pulley);
  rot.pulley.push(pulley);
  const outSide = new THREE.Group(); // everything after the coupling
  // pillow-block bearings
  for (const z of [pz - 0.56, pz + 0.56]) {
    pulleyGroup.add(mesh(new RoundedBoxGeometry(0.2, 0.16, 0.1, 2, 0.02).translate(0, 0, z), M.gearPaint));
    pulleyGroup.add(mesh(box(0.3, 0.03, 0.12, 0, -0.09, z), M.frameSteel));
  }
  outSide.add(gear, pulleyGroup);

  // ───────────── belt conveyor ─────────────
  const conv = new THREE.Group();
  const beltTopY = pulleyGroup.position.y + PULLEY_R + 0.006;
  const cx = pulleyGroup.position.x;
  const xStart = -4.2;
  const halfW = 0.42;
  // troughed carrying strand: cross-section (z, y) points
  const prof = [[-halfW, 0.13], [-0.16, 0.0], [0.16, 0.0], [halfW, 0.13]];
  function strip(x0, x1, profile, y0) {
    const zs = [], ys = [];
    for (let i = 0; i < profile.length - 1; i++) {
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        zs.push(profile[i][0] + (profile[i + 1][0] - profile[i][0]) * t);
        ys.push(profile[i][1] + (profile[i + 1][1] - profile[i][1]) * t);
      }
    }
    zs.push(profile[profile.length - 1][0]); ys.push(profile[profile.length - 1][1]);
    const nx = 60, nz = zs.length;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      for (let j = 0; j < nz; j++) { pos.push(x, y0 + ys[j], pz + zs[j]); uv.push(j / (nz - 1), (x - x0) / 0.9); }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz - 1; j++) {
      const a = i * nz + j, b = a + 1, c = a + nz, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const beltMat = M.belt.clone();
  beltMat.map = M.belt.map.clone();
  beltMat.map.needsUpdate = true;
  beltMat.side = THREE.DoubleSide;
  // flatten the trough towards the pulley (transition length)
  const carry = strip(xStart, cx - 0.7, prof, beltTopY - 0.13);
  conv.add(mesh(carry, beltMat));
  const trans = strip(cx - 0.7, cx, [[-halfW, 0.0], [-0.16, 0.0], [0.16, 0.0], [halfW, 0.0]], beltTopY);
  // blend transition: lift trough wings linearly
  {
    const p = trans.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - pz;
      const t = (x - (cx - 0.7)) / 0.7;
      const wing = Math.max(0, Math.abs(z) - 0.16) / (halfW - 0.16);
      p.setY(i, (1 - t) * (beltTopY - 0.13 + Math.min(1, wing) * 0.13) + t * beltTopY);
    }
    trans.computeVertexNormals();
  }
  conv.add(mesh(trans, beltMat));
  const ret = strip(xStart, cx, [[-halfW, 0], [halfW, 0]], pulleyGroup.position.y - PULLEY_R - 0.006);
  conv.add(mesh(ret, beltMat));
  // wrap around pulley
  const wrap = new THREE.CylinderGeometry(PULLEY_R + 0.006, PULLEY_R + 0.006, halfW * 2, 48, 1, true, 0, Math.PI);
  wrap.rotateX(Math.PI / 2);
  wrap.rotateZ(-Math.PI / 2);
  wrap.translate(cx, pulleyGroup.position.y, pz);
  conv.add(mesh(wrap, beltMat));
  // stringers + idler sets + legs
  const st = [];
  for (const z of [pz - 0.55, pz + 0.55]) st.push(box(-xStart + cx - 0.3, 0.12, 0.05, (xStart + cx - 0.3) / 2, beltTopY - 0.24, z));
  for (let x = xStart + 0.4; x < cx - 0.4; x += 1.1) {
    for (const z of [pz - 0.55, pz + 0.55]) st.push(box(0.06, beltTopY - 0.24 - FLOOR_Y, 0.06, x, (beltTopY - 0.24 + FLOOR_Y) / 2, z));
    st.push(box(0.05, 0.05, 1.1, x, beltTopY - 0.2, pz));
  }
  conv.add(mesh(mergeGeometries(st), M.frameSteel));
  const idlers = [];
  for (let x = xStart + 0.4; x < cx - 0.75; x += 1.1) {
    idlers.push(cylZ(0.055, -0.15, 0.15, 24).translate(x, beltTopY - 0.13 - 0.06, pz));
    for (const s of [-1, 1]) {
      const g = cylZ(0.055, -0.13, 0.13, 24);
      g.rotateX(s * -0.52);
      g.translate(x, beltTopY - 0.065 - 0.06, pz + s * 0.29);
      idlers.push(g);
    }
    idlers.push(cylZ(0.05, -0.45, 0.45, 24).translate(x + 0.55, pulleyGroup.position.y - PULLEY_R - 0.06, pz));
  }
  conv.add(mesh(mergeGeometries(idlers), M.idler));
  // bulk material (ore lumps) on the carrying strand
  const R = rng(5);
  const nOre = 220;
  const oreGeo = new THREE.DodecahedronGeometry(0.035, 0);
  const ore = new THREE.InstancedMesh(oreGeo, M.ore, nOre);
  ore.castShadow = true;
  const oreData = [];
  for (let i = 0; i < nOre; i++) {
    const z = (R() - 0.5) * 0.5;
    oreData.push({ x: xStart + R() * (cx - 0.75 - xStart), z, s: 0.5 + R() * 0.9, rx: R() * 6, ry: R() * 6 });
  }
  conv.add(ore);
  outSide.add(conv);
  root.add(outSide);

  // ───────────── coupling guard (perforated, semi-transparent) ─────────────
  const guardMat = M.guard.clone();
  guardMat.alphaMap = perforation(26);
  guardMat.alphaMap.repeat.set(3, 2);
  const guard = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.5, 48, 1, true, -Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2).translate(0.07, 0, 0), guardMat, { cast: false });
  guard.renderOrder = 7;
  root.add(guard);

  const dummy = new THREE.Object3D();
  let beltOffset = 0;
  /** n1, n2 in rpm; dt real s; vis = visual time scale of rotation. */
  function update(dt, thMotor, thOut, n2, beltVis) {
    for (const f of rot.motor) f.rotation.x = thMotor;
    const thPulley = -thOut / GEAR_RATIO;
    pulley.rotation.z = thPulley;
    const v = ((n2 / 60) * 2 * Math.PI / GEAR_RATIO) * PULLEY_R; // m/s
    beltOffset += v * dt * beltVis;
    beltMat.map.offset.y = -beltOffset / 0.9;
    for (let i = 0; i < nOre; i++) {
      const o = oreData[i];
      let x = o.x + beltOffset;
      const span = cx - 0.75 - xStart;
      x = xStart + ((((x - xStart) % span) + span) % span);
      const trough = Math.max(0, Math.abs(o.z) - 0.16) / (halfW - 0.16) * 0.13;
      dummy.position.set(x, beltTopY - 0.13 + trough + 0.03 * o.s, pz + o.z);
      dummy.rotation.set(o.rx, o.ry, 0);
      dummy.scale.setScalar(o.s);
      dummy.updateMatrix();
      ore.setMatrixAt(i, dummy.matrix);
    }
    ore.instanceMatrix.needsUpdate = true;
  }

  const shift = { motor: 0, out: 0, none: 0 };
  function setCouplingLength(LG) {
    const half = (LG - 299) / 2000;
    shift.motor = -half; shift.out = half;
    motor.position.x = -half;
    outSide.position.x = half;
    frame.scale.x = 1 + (2 * half) / 2.25;
    guard.scale.x = 1 + (2 * half) / 0.5;
    guard.position.x = -0.07 * (guard.scale.x - 1);
  }

  return { root, update, guard, shift, setCouplingLength };
}
