import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSectionFill } from './sectionFill.js';
import { revolve, arc, P, tag, sectorPrism, hexPrism, cylX, bladeGeometry } from './geom.js';
import { GEO, COUPLING_TYPES } from '../data/fludexData.js';
import { componentsFor } from './components.js';

/**
 * Procedural fluid couplings: FAD size 395, FVD size 370, FND size 370 (long hub). Proportions follow the public
 * catalogue outline and sectional drawings. Built in millimetres inside a root group scaled to metres.
 * Axis = +X, drive (motor) end at x = 0, output end at x = LG.
 *
 * All three share the blade-wheel unit (101, 102, 105, bearings, seals, plugs), drawn for size 395 and scaled by
 * `type.k`. Two rotors turn without a rigid connection:
 *   outer — housing 101/102.  Output side (turbine) in FAD, input side (pump) in FVD and FND
 *   inner — wheel 105 with shaft 106.  Input side in FAD, output side in FVD and FND
 */
export function buildCoupling({ M, CAP }, typeId = 'FAD') {
  const type = COUPLING_TYPES[typeId];
  const COMPONENTS = componentsFor(typeId);
  const { k, coreX } = type;
  const outer = type.outer, inner = outer === 'pump' ? 'turbine' : 'pump';
  const isFAD = typeId === 'FAD';
  const { xc, Rm, a } = GEO;
  const root = new THREE.Group();
  root.name = `coupling:${typeId}`;
  root.scale.setScalar(0.001);
  root.position.x = -Math.ceil(type.LG / 2) / 1000; // centre the assembly on the origin

  const parts = {};
  for (const c of COMPONENTS) {
    const slot = new THREE.Group();
    slot.name = `slot:${c.id}`;
    root.add(slot);
    parts[c.id] = { info: c, slot, spins: {}, meshes: [], caps: [], radial: {} };
  }
  const pickables = [];
  const fill = createSectionFill(M.paint.clippingPlanes);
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

  /**
   * Add a mesh (or instanced mesh) to component `id`. `mat` is a material key or array of keys.
   * Geometry is given in the coordinates of the size-395 blade-wheel unit unless `real` is set (true mm from the drive end).
   */
  function add(id, geo, mat, opts = {}) {
    const { rotor, cap = true, instances, shadow = true, exExtra = 0, edges = false, real = false, baked = false } = opts;
    if (!real && !baked && !isFAD) geo.applyMatrix4(new THREE.Matrix4().makeScale(k, k, k).setPosition(coreX, 0, 0));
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
    if (cap && keys[0] === 'oil') {
      const c = new THREE.Mesh(geo, CAP.oil);
      Object.assign(c.userData, { componentId: id, isCap: true });
      c.visible = false;
      mesh.add(c);
      parts[id].caps.push(c);
      pickables.push(c);
    } else if (cap && CAP[keys[0]]) pickables.push(fill.addSolid(mesh, id, CAP[keys[0]].color.getHex()));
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
  // FVD/FND: a flat flange on the drive side carries the delay chamber
  const hubFace = isFAD
    ? P([62.5, 0, 0], [121, 0, 0], fil(121, 6, 6, 270, 360, 0), [127, 18, 0], fil(133, 18, 6, 180, 90, 0))
    : P([62.5, 0, 0], [146.5, 0, 0], [148, 1.5, 0], [148, 18, 0], fil(154, 18, 6, 180, 90, 0));
  const housingGeo = revolve(P(
    hubFace,
    [190, 24, 0], fil(190, 39, 15, 270, 360, 0, 10), [205, 60, 0], [206.5, 63, 0], [209, 66, 0],
    [220, 66, 0], fil(220, 70, 4, 270, 360, 0), [224, 82, 0], [223, 85, 1], [201, 85, 1],
    tag(arc(Rm, xc, a, 357, 183, 56), 1),
    [93, 85, 1], [88, 85, 1], [84, 80, 1], [56, 70, 1], [48, 66, 1], [48, 34, 1], [62.5, 30, 1],
  ), { segments: 160 });
  add('housing', housingGeo, ['paint', 'castAlHousing'], { edges: true });

  // turbine blades (integral with 101)
  const nT = GEO.turbineBlades;
  const tBlade = bladeGeometry({ xc, Rm, R: a + 2, gap: 3, t: GEO.bladeT, side: -1 });
  // blades are not cut (like ribs in a drawing); otherwise a whole blade would flash up each time it passes the plane
  add('blades101', tBlade, 'castAlBlade', { cap: false, instances: Array.from({ length: nT }, (_, i) => rotX((360 * i) / nT)) });

  // ───────────── 105 pump impeller (inner blade wheel) ─────────────
  const pumpGeo = revolve(P(
    tag(arc(Rm, xc, a, 3, 177, 56), 0),
    tag(arc(Rm, xc, a + GEO.shellT, 177, 135, 10), 0),
    [90, 122], [66, 116], [60, 112], [40.3, 112], [40.3, 160], [56, 160], [62, 156], [96, 151], [128, 148],
    tag(arc(Rm, xc, a + GEO.shellT, 78, 3, 26), 0),
  ), { segments: 160 });
  add('wheel105', pumpGeo, 'castAl');
  const nP = GEO.pumpBlades;
  const pBlade = bladeGeometry({ xc, Rm, R: a + 2, gap: 3, t: GEO.bladeT, side: 1 });
  add('wheel105', pBlade, 'castAlBlade', { cap: false, instances: Array.from({ length: nP }, (_, i) => rotX((360 * i) / nP + 3)) });

  // ───────────── 102 cover ─────────────
  // FAD: the cover hub carries the cams of the add-on coupling. FVD/FND: plain hub with the shaft seal.
  const coverHub = isFAD
    ? P([58, 196, 1], [118, 196, 1], [136, 196, 0], [141, 193, 0], [142, 189, 0], [145, 186, 0])
    : P([58, 192, 1], [96, 192, 0], [100, 189, 0], [104, 186, 0]);
  const coverGeo = revolve(P(
    [208, 85, 1], tag(arc(Rm, xc, 62, 4, 90, 40), 1),
    [128, 153, 1], [100, 157, 1], [66, 163, 1], [62.5, 163, 1], [62.5, 184, 1], [58, 186, 1], coverHub, [196, 186, 0],
    fil(196, 176, 10, 90, 0, 0), [206, 172, 0], [207, 153, 0], [209, 149, 0], [214, 147, 0],
    fil(219, 141, 5, 90, 0, 0), [224, 90, 0], [223, 86, 1],
  ), { segments: 160 });
  add('cover', coverGeo, ['paint', 'castAlHousing'], { edges: true });

  // ───────────── 106 shaft and its axial retention ─────────────
  if (isFAD) {
    const claws1 = mergeGeometries(Array.from({ length: GEO.claws }, (_, i) => sectorPrism(72, 110, i * 72 - 11, i * 72 + 11, 196, 214, 1.2)));
    add('cover', claws1, 'castAlHousing');
    add('hollowShaft', revolve(P([30.5, 0], [39, 0], [40, 1], [40, 199], [39, 200], [30.5, 200], [30, 199], [30, 1]), { segments: 96 }), 'steel');
    const kw = new THREE.BoxGeometry(200, 3.2, 18); // keyway in the bore (dark groove strip)
    kw.translate(100, 30.6, 0);
    add('hollowShaft', kw, 'blackOxide', { cap: false, shadow: false });
    add('retainer', mergeGeometries([cylX(36, 200.5, 206, 64), cylX(11, 206, 213, 32)]), 'zinc');
  } else if (typeId === 'FVD') {
    const e = (type.LG - coreX) / k; // output end of the hollow shaft = LG
    add('hollowShaft', revolve(P([27, 0], [39, 0], [40, 1], [40, e - 1], [39, e], [27, e]), { segments: 96 }), 'steel');
    const kw = new THREE.BoxGeometry(150, 3.2, 15);
    kw.translate(e - 75, 27.4, 0);
    add('hollowShaft', kw, 'blackOxide', { cap: false, shadow: false });
    add('retainer', mergeGeometries([cylX(36, -6.5, -0.5, 64), cylX(11, -13, -6.5, 32)]), 'zinc');
  } else {
    const e = (400 - coreX) / k; // stub end inside part 2
    add('hollowShaft', revolve(P([14, 0], [39, 0], [40, 1], [40, 198], [38, 200.5], [32, 200.5], [32, e - 1], [31, e], [0, e], [0, 24], [14, 24]), { segments: 96 }), 'steel');
    const kf = new THREE.BoxGeometry(56, 7, 16);
    kf.translate(369, 28.5, 0);
    add('hollowShaft', kf, 'zinc', { cap: false, real: true });
    add('retainer', mergeGeometries([cylX(38, 139.5, 144.8, 64), cylX(11, 144.8, 151, 32)]), 'zinc', { real: true });
  }

  // ───────────── bearings (inner ring: pump, outer ring: turbine, balls: cage speed) ─────────────
  function bearing(id, x0, ri, ro) {
    const w = 22, x1 = x0 + w, pm = (ri + ro) / 2, ball = (ro - ri) * 0.31;
    const innerRing = revolve(P([ri + 0.2, x0 + 0.6], [pm - ball * 0.55, x0], [pm - ball * 0.45, x0 + 1], [pm - ball * 0.45, x0 + w / 2 - ball * 0.75],
      fil(pm, x0 + w / 2, ball * 1.02, 180 + 48, 180 - 48, 0, 8), [pm - ball * 0.45, x0 + w / 2 + ball * 0.75],
      [pm - ball * 0.45, x1 - 1], [pm - ball * 0.55, x1], [ri + 0.2, x1 - 0.6]), { segments: 96 });
    const outerRing = revolve(P([pm + ball * 0.55, x0], [ro - 0.6, x0], [ro, x0 + 0.6], [ro, x1 - 0.6], [ro - 0.6, x1], [pm + ball * 0.55, x1],
      [pm + ball * 0.45, x1 - 1], [pm + ball * 0.45, x0 + w / 2 + ball * 0.75], fil(pm, x0 + w / 2, ball * 1.02, 48, -48, 0, 8),
      [pm + ball * 0.45, x0 + w / 2 - ball * 0.75], [pm + ball * 0.45, x0 + 1]), { segments: 96 });
    add(id, innerRing, 'steelPolished', { rotor: inner });
    add(id, outerRing, 'steelPolished', { rotor: outer });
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
  add('sealOut', seal(186.2, isFAD ? 9.4 : 5.6, 40.1, 57.9), 'seal');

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

  let delayOil = null, holeViews = null;
  if (isFAD) buildFadOutput();
  else {
    buildDelayChamber();
    buildNeupex180(typeId === 'FVD' ? 0 : 334, typeId === 'FVD' ? 4 : 5);
    buildShafts();
  }

  function buildFadOutput() {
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
    const msGeo = cylX(29.9, -320, 139.5, 48);
    add('motorShaft', msGeo, 'shaftCtx', { cap: false });
    const key1 = new THREE.BoxGeometry(110, 7, 17.6);
    key1.translate(70, 29.5, 0);
    add('motorShaft', key1, 'keySteel', { cap: false });
    const os = cylX(32.4, 215.5, 460, 48);
    add('outputShaft', os, 'shaftCtx', { cap: false });
    const key2 = new THREE.BoxGeometry(80, 7, 18);
    key2.translate(255, 32, 0);
    add('outputShaft', key2, 'keySteel', { cap: false });
  }

  /** Delay chamber 115 (FVD) or hub carrier 120 with the large delay chamber (FND), its oil and the return holes. */
  function buildDelayChamber() {
    const fvd = typeId === 'FVD';
    const body = fvd
      ? P([55.5, 158, 1], [55.5, 121, 0], [59, 117, 0], [112, 117, 0], [119, 121, 0], [121, 128, 0], [122, 147, 0], [125, 150, 0],
        [137.5, 150, 0], [138.7, 151.2, 0], [138.7, 161, 1], [114.5, 161, 1], [114, 127, 1], [109, 123, 1], [65, 123, 1], [62, 126, 1], [62, 158, 1])
      : P([30.2, 0, 1], [59, 0, 0], [62, 3, 0], [64, 42, 0], fil(74, 44, 10, 180, 100, 0), [104, 62, 0], fil(112, 74, 11, 270, 360, 0), [126, 130, 0], [129, 134, 0],
        [137.5, 134, 0], [138.7, 135.2, 0], [138.7, 145, 1], [118, 145, 1], [116, 80, 1], [109, 72, 1], [80, 70, 1], [71, 76, 1], [69, 144.5, 1],
        [44, 144.5, 1], [44, 139.5, 1], [30.2, 139.5, 1]);
    add('delayChamber', revolve(body, { segments: 144 }), ['paint', 'castAlHousing'], { edges: true, real: true });
    const flangeX = fvd ? 150 : 134;
    const flangeBolt = mergeGeometries([hexPrism(13, flangeX - 8, flangeX), cylX(9, flangeX - 1, flangeX + 0.4, 20).toNonIndexed()]);
    flangeBolt.translate(0, 131, 0);
    add('delayChamber', flangeBolt, 'blackOxide', { real: true, instances: Array.from({ length: 12 }, (_, i) => rotX(i * 30 + 15)) });
    const drain = new THREE.CylinderGeometry(7, 7, 6, 6).toNonIndexed();
    drain.computeVertexNormals();
    drain.translate(fvd ? 134 : 98, fvd ? 123.5 : 127, 0);
    add('drain173', drain, 'zinc', { real: true, instances: [rotX(45), rotX(225)] });

    // return holes: from the delay chamber obliquely outward into the working chamber
    const [x0, r0] = HOLE.from, [x1, r1] = HOLE.to;
    const len = Math.hypot(x1 - x0, r1 - r0);
    const hole = new THREE.CylinderGeometry(3.4, 3.4, len, 16);
    hole.rotateZ(-Math.atan2(x1 - x0, r1 - r0));
    hole.translate((x0 + x1) / 2, (r0 + r1) / 2, 0);
    const turning = add('holes', hole, 'blackOxide', { cap: false, shadow: false, instances: Array.from({ length: type.holes }, (_, i) => rotX((360 * i) / type.holes + 8)) });
    // in the cutaway one hole is turned into each cut face, as a section drawing shows it
    const inSection = add('holes', hole.clone(), 'hole', { baked: true, shadow: false, rotor: 'section', instances: [rotX(0), rotX(90)] });
    holeViews = { turning, inSection };

    // oil waiting in the delay chamber: solid annulus, cut to the actual level in the shader, plus its free surface
    const [ri, ro, xa, xb] = fvd ? [62.5, 113.5, 124, 160] : [71.5, 115.5, 73, 144];
    const g = revolve(P([ri, xa], [ro, xa], [ro, xb], [ri, xb]), { segments: 120 });
    const oil = new THREE.Mesh(g, M.oilDelay);
    const surf = new THREE.Mesh(cylX(1, xa, xb, 120, true), M.oilDelaySurface);
    oil.renderOrder = surf.renderOrder = 2;
    spin('delayChamber').add(oil, surf);
    // the same oil on the two cut faces (does not turn)
    const face = new THREE.PlaneGeometry(xb - xa, ro - ri).translate((xa + xb) / 2, (ri + ro) / 2, 0.4);
    const section = new THREE.Mesh(mergeGeometries([face, face.clone().applyMatrix4(rotX(90)).translate(0, 0.8, 0)]), M.oilDelaySection);
    section.renderOrder = 2;
    section.visible = false;
    parts.delayChamber.slot.add(section);
    delayOil = { ri, ro, xa, xb, oil, surf, section };
  }

  /** N-EUPEX D 180. `dx` = free end of hub part 2, `S` = gap between part 2/3 and the pocket part. */
  function buildNeupex180(dx, S) {
    const X = dx + 70 + S;
    const real = { real: true };
    add('part2', revolve(P([30.2, dx, 1], [51, dx, 0], [54, dx + 3, 0], [54, dx + 46.5, 0], [73, dx + 46.5, 0], [73, dx + 70, 1], [30.2, dx + 70, 1]), { segments: 112 }), ['castIron', 'castIronMachined'], real);
    const setScrew = new THREE.CylinderGeometry(4, 4, 3, 16).translate(dx + 18, 54, 0);
    add('part2', setScrew, 'blackOxide', { cap: false, real: true });
    add('part3', revolve(P([54.6, dx + 36], [86, dx + 36], [90, dx + 40], [90, dx + 69], [89, dx + 70], [74.5, dx + 70], [74.5, dx + 46], [54.6, dx + 46]), { segments: 112 }), 'castIron', real);
    const five = (f) => mergeGeometries(Array.from({ length: GEO.claws }, (_, i) => f(i * 72)));
    add('part3', five((d) => sectorPrism(62, 86, d + 25, d + 47, dx + 68, X + 25, 1)), 'castIron', real);
    const screw = cylX(5.5, dx + 28, dx + 36, 20);
    screw.translate(0, 66, 0);
    add('part3', screw, 'blackOxide', { real: true, instances: Array.from({ length: 6 }, (_, i) => rotX(i * 60)) });
    add('elastomers', mergeGeometries([11.8, 47.8].map((o) => five((d) => sectorPrism(63.5, 85.5, d + o, d + o + 12.4, X + 1.5, X + 27, 2)))), 'elastomer', real);
    add('pocket', revolve(P([88.5, X], [94, X], [95, X + 1], [95, X + 31], [111, X + 32], [112, X + 33], [112, X + 43], [52, X + 43], [52, X + 30], [88.5, X + 30]), { segments: 112 }), 'castIron', real);
    add('pocket', five((d) => sectorPrism(62, 88, d - 11, d + 11, X + 3, X + 30.5, 1)), 'castIron', real);
    const head = hexPrism(12, X + 24.5, X + 32);
    head.translate(0, 103.5, 0);
    add('pocket', head, 'zinc', { real: true, instances: Array.from({ length: 8 }, (_, i) => rotX(i * 45 + 10)) });
  }

  /** Motor and driven shaft; the FND also gets its output hub, part 11. */
  function buildShafts() {
    const fvd = typeId === 'FVD';
    add('motorShaft', cylX(29.9, -320, fvd ? 140 : 139, 48), 'shaftCtx', { cap: false, real: true });
    const key = new THREE.BoxGeometry(fvd ? 58 : 110, 7, 17.6);
    key.translate(fvd ? 35 : 72, 29.5, 0);
    add('motorShaft', key, 'keySteel', { cap: false, real: true });
    add('outputShaft', cylX(24.9, fvd ? 201 : 456, type.LG + 161, 48), 'shaftCtx', { cap: false, real: true });
    if (fvd) return;
    add('part11', revolve(P([25.1, 452.2, 1], [110.5, 452.2, 0], [112, 453.7, 0], [112, 463, 0], [62, 465, 0], [54, 471, 0], [54, 521, 0], [51, 524, 1], [25.1, 524, 1]), { segments: 112 }), ['castIron', 'castIronMachined'], { real: true });
    const setScrew = new THREE.CylinderGeometry(4, 4, 3, 16).translate(500, 54, 0);
    add('part11', setScrew, 'blackOxide', { cap: false, real: true });
  }

  // ───────────── working chamber oil body (realistic oil mode) ─────────────
  const oilGeo = new THREE.TorusGeometry(Rm, a - 0.6, 48, 200);
  oilGeo.rotateY(Math.PI / 2);
  oilGeo.translate(xc, 0, 0);
  const oilMesh = add('chamber', oilGeo, 'oil', { shadow: false });
  oilMesh.renderOrder = 2;
  oilMesh.castShadow = false;

  // ───────────── per-frame update ─────────────
  function update({ thPump, thTurb, explode }) {
    const [thIn, thOut] = inner === 'pump' ? [thPump, thTurb] : [thTurb, thPump];
    const thCage = (thIn * 40.2 + thOut * 62.4) / (40.2 + 62.4);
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
  }

  function setCaps(on) {
    for (const id in parts) for (const c of parts[id].caps) c.visible = on;
    fill.setVisible(on);
    if (holeViews) { holeViews.turning.visible = !on; holeViews.inSection.visible = on; }
    if (delayOil) delayOil.section.userData.on = on;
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

  return { type, root, sectionPlanes: fill.planes, highlightSection: fill.highlight, parts, pickables, update, setCaps, setEdges, anchorWorld, oilMesh, delayOil, fuseCore, edgeMat };
}

/** Return holes in the coordinates of the size-395 blade-wheel unit: [x, r] in the delay chamber → in the working chamber. */
export const HOLE = { from: [-2, 86], to: [62, 103] };

/** Holds one coupling per type (built on first use) and forwards to the active one. */
export function createCouplingSet(materials, first = 'FAD') {
  const root = new THREE.Group();
  root.name = 'couplings';
  const built = {};
  let cur;
  function setType(id) {
    if (!built[id]) {
      built[id] = buildCoupling(materials, id);
      root.add(built[id].root, built[id].sectionPlanes);
    }
    for (const key in built) { built[key].root.visible = key === id; if (key !== id) built[key].setCaps(false); }
    cur = built[id];
    return cur;
  }
  setType(first);
  return {
    root, setType,
    get active() { return cur; },
    get type() { return cur.type; },
    get parts() { return cur.parts; },
    get pickables() { return cur.pickables; },
    update: (o) => cur.update(o),
    setCaps: (on) => cur.setCaps(on),
    setEdges: (o) => cur.setEdges(o),
    highlightSection: (id) => cur.highlightSection(id),
    anchorWorld: (id, out) => cur.anchorWorld(id, out),
  };
}
