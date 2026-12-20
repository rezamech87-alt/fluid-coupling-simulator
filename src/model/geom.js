import * as THREE from 'three';

/**
 * Geometry helpers. Coordinates are millimetres in an (r, x) half-section; the shaft axis is +X.
 */

/** Points on a circular arc in the (r, x) plane; polar angle t in degrees (r = cr + R·cos t, x = cx + R·sin t). */
export function arc(cr, cx, R, t0, t1, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = THREE.MathUtils.degToRad(t0 + ((t1 - t0) * i) / n);
    out.push({ r: cr + R * Math.cos(t), x: cx + R * Math.sin(t), sm: i > 0 && i < n });
  }
  return out;
}

/** Normalise a mixed list of [r, x, m?] tuples and arc() point objects into {r, x, sm, m}. */
export function P(...items) {
  const pts = [];
  for (const it of items) {
    if (Array.isArray(it) && typeof it[0] === 'number') pts.push({ r: it[0], x: it[1], m: it[2] ?? 0, sm: !!it[3] });
    else if (Array.isArray(it)) for (const p of it) pts.push({ m: 0, ...p });
    else pts.push({ m: 0, ...it });
  }
  return pts;
}

/** Tag every point of an arc with a material index. */
export const tag = (pts, m) => pts.map((p) => ({ ...p, m }));

/**
 * Revolve a closed (r, x) profile 360° about the X axis with crisp edges (per-segment normals,
 * smoothed only at points flagged `sm`). Each segment's material index is taken from its start point
 * and emitted as geometry groups, so one solid can carry e.g. painted exterior + raw cast interior.
 */
export function revolve(points, { segments = 128, uScale = 1, vScale = 0.01 } = {}) {
  const n = points.length;
  let segs = [];
  for (let i = 0; i < n; i++) segs.push({ a: points[i], b: points[(i + 1) % n], m: points[i].m || 0 });
  // orientation: counter-clockwise in (r, x) gives outward normals
  let area = 0;
  for (const s of segs) area += s.a.r * s.b.x - s.b.r * s.a.x;
  if (area < 0) segs = segs.reverse().map((s) => ({ a: s.b, b: s.a, m: s.m }));
  segs = segs.filter((s) => Math.hypot(s.b.r - s.a.r, s.b.x - s.a.x) > 1e-6);
  for (const s of segs) {
    const dr = s.b.r - s.a.r, dx = s.b.x - s.a.x, l = Math.hypot(dr, dx);
    s.n = [dx / l, -dr / l]; // [n_r, n_x]
    s.len = l;
  }
  // smooth normals at flagged vertices
  const smooth = new Map();
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], nx = segs[(i + 1) % segs.length];
    if (s.b === nx.a && s.b.sm) {
      const v = [s.n[0] + nx.n[0], s.n[1] + nx.n[1]];
      const l = Math.hypot(v[0], v[1]) || 1;
      smooth.set(s.b, [v[0] / l, v[1] / l]);
    }
  }
  const pos = [], nor = [], uv = [], idx = [];
  const groups = [];
  let vlen = 0;
  for (const s of segs) {
    const base = pos.length / 3;
    const na = smooth.get(s.a) || s.n, nb = smooth.get(s.b) || s.n;
    for (const [p, nn, v] of [[s.a, na, vlen], [s.b, nb, vlen + s.len]]) {
      for (let j = 0; j <= segments; j++) {
        const f = (j / segments) * Math.PI * 2;
        const c = Math.cos(f), sn = Math.sin(f);
        pos.push(p.x, p.r * c, p.r * sn);
        nor.push(nn[1], nn[0] * c, nn[0] * sn);
        uv.push((j / segments) * uScale, v * vScale);
      }
    }
    vlen += s.len;
    const start = idx.length;
    const row = segments + 1;
    for (let j = 0; j < segments; j++) {
      const a = base + j, b = base + j + 1, d = base + row + j, c = base + row + j + 1;
      idx.push(a, b, d, b, c, d);
    }
    const last = groups[groups.length - 1];
    if (last && last.m === s.m) last.count += idx.length - start;
    else groups.push({ start, count: idx.length - start, m: s.m });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  for (const gr of groups) g.addGroup(gr.start, gr.count, gr.m);
  g.computeBoundingSphere();
  return g;
}

/**
 * Annular sector prism (claws, pockets, elastomer blocks) between radii r1–r2, angles a0–a1 (deg),
 * extruded axially from x0 to x1.
 */
export function sectorPrism(r1, r2, a0, a1, x0, x1, bevel = 0) {
  const s = new THREE.Shape();
  const A0 = THREE.MathUtils.degToRad(a0), A1 = THREE.MathUtils.degToRad(a1);
  s.moveTo(r2 * Math.cos(A0), r2 * Math.sin(A0));
  s.absarc(0, 0, r2, A0, A1, false);
  s.lineTo(r1 * Math.cos(A1), r1 * Math.sin(A1));
  s.absarc(0, 0, r1, A1, A0, true);
  s.closePath();
  const depth = Math.max(0.1, x1 - x0 - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(s, {
    depth, curveSegments: 10, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3,
  });
  // extrusion axis z → +X;  shape (u, v) → (y, z) with angle measured from +Y towards +Z
  g.applyMatrix4(new THREE.Matrix4().set(
    0, 0, 1, x0 + bevel,
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 0, 1,
  ));
  g.computeVertexNormals();
  return g;
}

/** Hexagonal prism along X (bolt heads, nuts, plugs), across-flats `af`, from x0 to x1. */
export function hexPrism(af, x0, x1) {
  const R = af / Math.sqrt(3);
  const g = new THREE.CylinderGeometry(R, R, x1 - x0, 6, 1, false);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  const n = g.toNonIndexed();
  n.computeVertexNormals();
  return n;
}

/** Cylinder along X from x0 to x1. */
export function cylX(r, x0, x1, seg = 48, open = false) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg, 1, open);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}

/** Half-disc blade outline for the working circuit, extruded tangentially (thickness t). */
export function bladeGeometry({ xc, Rm, R, gap, t, side }) {
  const s = new THREE.Shape();
  const h = Math.sqrt(R * R - gap * gap);
  const sg = side; // +1 pump (x > xc), −1 turbine
  s.moveTo(sg * gap, Rm - h);
  const steps = 40;
  const tStart = Math.atan2(-h, sg * gap), tEnd = Math.atan2(h, sg * gap);
  // sweep through the far side of the circle (away from the parting plane)
  let d = tEnd - tStart;
  if (sg > 0 && d < 0) d += Math.PI * 2;
  if (sg < 0 && d > 0) d -= Math.PI * 2;
  for (let i = 1; i <= steps; i++) {
    const tt = tStart + (d * i) / steps;
    s.lineTo(R * Math.cos(tt), Rm + R * Math.sin(tt));
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 1 });
  g.translate(xc, 0, -t / 2);
  g.computeVertexNormals();
  return g;
}
