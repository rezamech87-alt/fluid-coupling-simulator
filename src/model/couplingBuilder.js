import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { revolve, arc, P, tag, sectorPrism, hexPrism, cylX, bladeGeometry } from './geom.js';
import { GEO } from '../data/fludexData.js';
import { COMPONENTS } from './components.js';

/**
 * Procedural FAD-type fluid coupling, size 395 (proportions from the public catalogue outline drawing).
 * Built in millimetres inside a root group scaled to metres. Axis = +X, drive (motor) end at x = 0,
 * output end at x = LG = 299 mm.
 *
 * Rotating assemblies (no rigid connection between them):
 *   pump    — hollow shaft 106, inner blade wheel 105, bearing inner rings, retaining screw, motor shaft
 *   turbine — blade wheel housing 101 (integral turbine blades), cover 102, bolts, plugs, seals,
 *             bearing outer rings, N-EUPEX elements, part 3, part 2, driven shaft
 */
export function buildCoupling({ M, CAP }) {
  const { xc, Rm, a } = GEO;
  const root = new THREE.Group();
  root.name = 'coupling';
  root.scale.setScalar(0.001);
  root.position.x = -0.15; // centre the 299 mm assembly on the origin

  const parts = {};
  for (const c of COMPONENTS) {
    const slot = new THREE.Group();
    slot.name = `slot:${c.id}`;
    root.add(slot);
    parts[c.id] = { info: c, slot, spins: {}, meshes: [], caps: [], radial: {} };
  }
  const pickables = [];
  const edgeLines = [];
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0, depthWrite: false });

  function spin(id, rotor) {
    const p = parts[id];
    rotor = rotor || p.info.rotor;
    if (!p.spins[rotor]) {
      const s = new THREE.Group();
      s.userData.rotor = rotor;
      const r = new THREE.Group(); // radial explode sub-group (in the rotating frame)
      s.add(r);
      p.radial[rotor] = r;
      p.slot.add(s);
      p.spins[rotor] = s;
    }
    return p.radial[rotor];
  }

  /** Add a mesh (or instanced mesh) to component `id`. `mat` is a material key or array of keys. */
  function add(id, geo, mat, opts = {}) {
    const { rotor, cap = true, instances, shadow = true, exExtra = 0, edges = false } = opts;
    const keys = Array.isArray(mat) ? mat : [mat];
    const material = keys.length > 1 ? keys.map((k) => M[k]) : M[keys[0]];
    let mesh;
    if (instances) {
      mesh = new THREE.InstancedMesh(geo, material, instances.length);
      instances.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    } else mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.componentId = id;
    mesh.userData.exExtra = exExtra;
    const parent = spin(id, rotor);
    parent.add(mesh);
    parts[id].meshes.push(mesh);
    pickables.push(mesh);
    if (cap && CAP[keys[0]]) {
      let c;
      if (instances) {
        c = new THREE.InstancedMesh(geo, CAP[keys[0]], instances.length);
        c.instanceMatrix = mesh.instanceMatrix;
        c.computeBoundingSphere();
      } else c = new THREE.Mesh(geo, CAP[keys[0]]);
      c.userData.componentId = id;
      c.userData.isCap = true;
      c.visible = false;
      mesh.add(c);
      parts[id].caps.push(c);
      pickables.push(c);
    }
    if (edges) {
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), edgeMat);
      l.raycast = () => {};
      l.visible = false;
      mesh.add(l);
      edgeLines.push(l);
    }
    return mesh;
  }

  const rotX = (deg) => new THREE.Matrix4().makeRotationX(THREE.MathUtils.degToRad(deg));
  const fil = (cr, cx, R, t0, t1, m, n = 6) => tag(arc(cr, cx, R, t0, t1, n), m);

  // ───────────── 101 blade wheel housing (turbine side, painted outside / raw cast inside) ─────────────
  const housingGeo = revolve(P(
    [62.5, 0, 0], [121, 0, 0], fil(121, 6, 6, 270, 360, 0), [127, 18, 0], fil(133, 18, 6, 180, 90, 0),
    [190, 24, 0], fil(190, 39, 15, 270, 360, 0, 10), [205, 60, 0], [206.5, 63, 0], [209, 66, 0],
    [220, 66, 0], fil(220, 70, 4, 270, 360, 0), [224, 82, 0], [223, 85, 1], [201, 85, 1],
    tag(arc(Rm, xc, a, 357, 183, 56), 1),
    [93, 85, 1], [88, 85, 1], [84, 80, 1], [56, 70, 1], [48, 66, 1], [48, 34, 1], [62.5, 30, 1],
  ), { segments: 160 });
  add('housing', housingGeo, ['paint', 'castAlHousing'], { edges: true });

  // turbine blades (integral with 101)
  const nT = GEO.turbineBlades;
  const tBlade = bladeGeometry({ xc, Rm, R: a + 2, gap: 3, t: GEO.bladeT, side: -1 });
  add('turbine', tBlade, 'castAlBlade', { instances: Array.from({ length: nT }, (_, i) => rotX((360 * i) / nT)) });

  // ───────────── 105 pump impeller (inner blade wheel) ─────────────
  const pumpGeo = revolve(P(
    tag(arc(Rm, xc, a, 3, 177, 56), 0),
    tag(arc(Rm, xc, a + GEO.shellT, 177, 135, 10), 0),
    [90, 122], [66, 116], [60, 112], [40.3, 112], [40.3, 160], [56, 160], [62, 156], [96, 151], [128, 148],
    tag(arc(Rm, xc, a + GEO.shellT, 78, 3, 26), 0),
  ), { segments: 160 });
  add('pump', pumpGeo, 'castAl');
  const nP = GEO.pumpBlades;
  const pBlade = bladeGeometry({ xc, Rm, R: a + 2, gap: 3, t: GEO.bladeT, side: 1 });
  add('pump', pBlade, 'castAlBlade', { instances: Array.from({ length: nP }, (_, i) => rotX((360 * i) / nP + 3)) });

  // ───────────── 102 cover ─────────────
  const coverGeo = revolve(P(
    [208, 85, 1], tag(arc(Rm, xc, 62, 4, 90, 40), 1),
    [128, 153, 1], [100, 157, 1], [66, 163, 1], [62.5, 163, 1], [62.5, 184, 1], [58, 186, 1], [58, 196, 1],
    [118, 196, 1], [136, 196, 0], [141, 193, 0], [142, 189, 0], [145, 186, 0], [196, 186, 0],
    fil(196, 176, 10, 90, 0, 0), [206, 172, 0], [207, 153, 0], [209, 149, 0], [214, 147, 0],
    fil(219, 141, 5, 90, 0, 0), [224, 90, 0], [223, 86, 1],
  ), { segments: 160 });
  add('cover', coverGeo, ['paint', 'castAlHousing'], { edges: true });

  // N-EUPEX cams integral with the cover hub (part 1 function)
  const claws1 = mergeGeometries(Array.from({ length: GEO.claws }, (_, k) => sectorPrism(72, 110, k * 72 - 11, k * 72 + 11, 196, 214, 1.2)));
  add('cover', claws1, 'castAlHousing');

  // ───────────── 106 hollow shaft ─────────────
  const hsGeo = revolve(P([30.5, 0], [39, 0], [40, 1], [40, 199], [39, 200], [30.5, 200], [30, 199], [30, 1]), { segments: 96 });
  add('hollowShaft', hsGeo, 'steel');
  // keyway in the bore (dark groove strip)
  const kw = new THREE.BoxGeometry(200, 3.2, 18);
  kw.translate(100, 30.6, 0);
  add('hollowShaft', kw, 'blackOxide', { cap: false, shadow: false });

  // retaining end plate + screw (on the motor shaft end)
  add('retainer', mergeGeometries([cylX(36, 200.5, 206, 64), cylX(11, 206, 213, 32)]), 'zinc');

  // ───────────── bearings (inner ring: pump, outer ring: turbine, balls: cage speed) ─────────────
  function bearing(id, x0, ri, ro) {
    const w = 22, x1 = x0 + w, pm = (ri + ro) / 2, ball = (ro - ri) * 0.31;
    const inner = revolve(P([ri + 0.2, x0 + 0.6], [pm - ball * 0.55, x0], [pm - ball * 0.45, x0 + 1], [pm - ball * 0.45, x0 + w / 2 - ball * 0.75],
      fil(pm, x0 + w / 2, ball * 1.02, 180 + 48, 180 - 48, 0, 8), [pm - ball * 0.45, x0 + w / 2 + ball * 0.75],
      [pm - ball * 0.45, x1 - 1], [pm - ball * 0.55, x1], [ri + 0.2, x1 - 0.6]), { segments: 96 });
    const outer = revolve(P([pm + ball * 0.55, x0], [ro - 0.6, x0], [ro, x0 + 0.6], [ro, x1 - 0.6], [ro - 0.6, x1], [pm + ball * 0.55, x1],
      [pm + ball * 0.45, x1 - 1], [pm + ball * 0.45, x0 + w / 2 + ball * 0.75], fil(pm, x0 + w / 2, ball * 1.02, 48, -48, 0, 8),
      [pm + ball * 0.45, x0 + w / 2 - ball * 0.75], [pm + ball * 0.45, x0 + 1]), { segments: 96 });
    add(id, inner, 'steelPolished', { rotor: 'pump' });
    add(id, outer, 'steelPolished', { rotor: 'turbine' });
    const nb = 13;
    const bg = new THREE.SphereGeometry(ball, 20, 14);
    bg.translate(x0 + w / 2, pm, 0);
    add(id, bg, 'steelPolished', { rotor: 'cage', instances: Array.from({ length: nb }, (_, i) => rotX((360 * i) / nb)) });
    // pressed-steel cage
    const cage = revolve(P([pm - 1.2, x0 + 3], [pm + 1.2, x0 + 3], [pm + 1.2, x1 - 3], [pm - 1.2, x1 - 3]), { segments: 96 });
    add(id, cage, 'brass', { rotor: 'cage' });
  }
  bearing('bearingDrive', 8, 40.2, 62.4);
  bearing('bearingOut', 162.5, 40.2, 62.4);

  // ───────────── radial shaft seals ─────────────
  const seal = (x0, w, ri, ro) => revolve(P([ri, x0 + w * 0.15], [ri + 3, x0], [ro - 1, x0], [ro, x0 + 1], [ro, x0 + w - 1], [ro - 1, x0 + w],
    [ri + 5, x0 + w], [ri + 4, x0 + w * 0.55], [ri + 0.3, x0 + w * 0.4]), { segments: 96 });
  add('sealDrive', seal(0.3, 7.4, 40.1, 62.4), 'seal');
  add('sealOut', seal(186.2, 9.4, 40.1, 57.9), 'seal');

  // ───────────── O-ring in the flange joint ─────────────
  const or = new THREE.TorusGeometry(209.5, 1.6, 10, 180);
  or.rotateY(Math.PI / 2);
  or.translate(85, 0, 0);
  add('oring', or, 'rubber');

  // ───────────── housing connection bolts (through-bolts + nuts) ─────────────
  const nB = GEO.bolts, bR = 214;
  const boltPos = Array.from({ length: nB }, (_, i) => rotX((360 * (i + 0.5)) / nB));
  const head = hexPrism(17, 58, 66);
  head.translate(0, bR, 0);
  add('bolts', head, 'blackOxide', { instances: boltPos });
  const shank = cylX(5, 58, 159.5, 20);
  shank.translate(0, bR, 0);
  add('bolts', shank, 'blackOxide', { instances: boltPos });
  const nut = mergeGeometries([hexPrism(17, 148.6, 157.6), cylX(9.6, 146.8, 148.6, 24).toNonIndexed()]);
  nut.translate(0, bR, 0);
  add('bolts', nut, 'zinc', { instances: boltPos, exExtra: 560 });

  // ───────────── 153 filler plugs (drive face) & 103 fusible safety plug (rim) ─────────────
  const plugGeo = mergeGeometries([hexPrism(17, 15.5, 22.5), cylX(10.5, 22.5, 24.5, 24).toNonIndexed(), cylX(4, 14.5, 15.5, 16).toNonIndexed()]);
  plugGeo.translate(0, 165, 0);
  add('fillPlug', plugGeo, 'zinc', { instances: [rotX(90), rotX(270)] });

  const fpBody = new THREE.CylinderGeometry(11.5, 11.5, 4, 32).translate(0, 223, 0);
  const fpHex = new THREE.CylinderGeometry(19 / Math.sqrt(3), 19 / Math.sqrt(3), 7, 6).toNonIndexed().translate(0, 228.5, 0);
  fpHex.computeVertexNormals();
  const fusiblePlugGeo = mergeGeometries([fpBody.toNonIndexed(), fpHex]);
  fusiblePlugGeo.translate(118, 0, 0);
  add('fusePlug', fusiblePlugGeo, 'brass');
  const fpCore = new THREE.CylinderGeometry(4.2, 4.2, 2.2, 24).translate(118, 233, 0);
  const fuseCore = add('fusePlug', fpCore, 'fusible');

  // ───────────── N-EUPEX D add-on coupling ─────────────
  const elastGeos = [];
  for (let k = 0; k < GEO.claws; k++) {
    elastGeos.push(sectorPrism(76, 106, k * 72 + 11.8, k * 72 + 24.2, 198.5, 215.5, 2.6));
    elastGeos.push(sectorPrism(76, 106, k * 72 + 47.8, k * 72 + 60.2, 198.5, 215.5, 2.6));
  }
  add('elastomers', mergeGeometries(elastGeos), 'elastomer');

  const p3Ring = revolve(P([66.5, 218.5], [110, 218.5], [112.5, 221], [112.5, 247.5], [110, 250], [66.5, 250]), { segments: 128 });
  add('part3', p3Ring, 'castIron');
  const claws3 = mergeGeometries(Array.from({ length: GEO.claws }, (_, k) => sectorPrism(72, 110, k * 72 + 25, k * 72 + 47, 200.5, 219.5, 1.2)));
  add('part3', claws3, 'castIron');

  const p2 = revolve(P(
    [32.5, 209, 1], [62, 209, 0], [66, 213, 0], [66, 250, 0], [100, 250, 0], [104, 253, 0], [104, 259, 0], [100, 262, 0],
    [64, 262, 0], [62, 264, 0], [62, 296, 0], [59, 299, 1], [32.5, 299, 1],
  ), { segments: 128 });
  add('part2', p2, ['castIron', 'castIronMachined']);
  const screwHead = mergeGeometries([cylX(6.8, 262, 270, 24).toNonIndexed()]);
  screwHead.translate(0, 86, 0);
  add('part2', screwHead, 'blackOxide', { instances: Array.from({ length: 6 }, (_, i) => rotX(i * 60 + 36)) });
  const setScrew = new THREE.CylinderGeometry(4, 4, 3, 16).translate(282, 62.5, 0);
  add('part2', setScrew, 'blackOxide', { cap: false });

  // ───────────── context shafts ─────────────
  const ms = new THREE.Group();
  const msGeo = cylX(29.9, -320, 139.5, 48);
  add('motorShaft', msGeo, 'shaftCtx', { cap: false });
  const key1 = new THREE.BoxGeometry(110, 7, 17.6);
  key1.translate(70, 29.5, 0);
  add('motorShaft', key1, 'keySteel', { cap: false });
  void ms;
  const os = cylX(32.4, 215.5, 460, 48);
  add('outputShaft', os, 'shaftCtx', { cap: false });
  const key2 = new THREE.BoxGeometry(80, 7, 18);
  key2.translate(255, 32, 0);
  add('outputShaft', key2, 'keySteel', { cap: false });

  // ───────────── working chamber oil body (realistic oil mode) ─────────────
  const oilGeo = new THREE.TorusGeometry(Rm, a - 0.6, 48, 200);
  oilGeo.rotateY(Math.PI / 2);
  oilGeo.translate(xc, 0, 0);
  const oilMesh = add('chamber', oilGeo, 'oil', { shadow: false });
  oilMesh.renderOrder = 2;
  oilMesh.castShadow = false;

  // ───────────── per-frame update ─────────────
  const tmp = new THREE.Vector3();
  function update({ thPump, thTurb, explode }) {
    const thCage = (thPump * 40.2 + thTurb * 62.4) / (40.2 + 62.4);
    for (const id in parts) {
      const p = parts[id];
      p.slot.position.x = p.info.ex * explode;
      for (const r in p.spins) {
        const s = p.spins[r];
        s.rotation.x = r === 'pump' ? thPump : r === 'turbine' ? thTurb : r === 'cage' ? thCage : 0;
        p.radial[r].position.y = (p.info.exR || 0) * explode;
      }
      for (const m of p.meshes) if (m.userData.exExtra) m.position.x = m.userData.exExtra * explode;
    }
    void tmp;
  }

  function setCaps(on) {
    for (const id in parts) for (const c of parts[id].caps) c.visible = on;
  }
  function setEdges(opacity) {
    edgeMat.opacity = opacity;
    for (const l of edgeLines) l.visible = opacity > 0.01;
  }
  /** World position of a component's label anchor (follows explode, not rotation). */
  function anchorWorld(id, out = new THREE.Vector3()) {
    const p = parts[id];
    const [x, y, z] = p.info.anchor;
    out.set(x, y, z);
    if (p.info.exR) out.y += p.info.exR * (p.slot.position.x / (p.info.ex || 1));
    return p.slot.localToWorld(out);
  }

  return { root, parts, pickables, update, setCaps, setEdges, anchorWorld, oilMesh, fuseCore, edgeMat };
}
