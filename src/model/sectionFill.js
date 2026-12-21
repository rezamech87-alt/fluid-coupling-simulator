import * as THREE from 'three';

/**
 * Filled cut faces for the cutaway view. For every pixel the stencil buffer counts back faces minus front faces of a
 * solid that is left after clipping; where the sum is not zero, the line of sight enters the solid through the cut, so
 * the two cutting planes are painted there. The faces are flat and closed, as in a technical section drawing.
 * Castings are hatched, neighbouring parts in opposite directions; bolts, shafts and bearings stay plain.
 */
const counter = (side, op, cutPlanes) => {
  const m = new THREE.MeshBasicMaterial({
    side, colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: op, stencilZFail: op, stencilFail: op,
  });
  m.clippingPlanes = cutPlanes;
  m.clipIntersection = true;
  return m;
};

/** Hatching: +1 / −1 = direction, 0 = none. */
const HATCH = { housing: 1, delayChamber: -1, cover: -1, wheel105: 1, part2: 1, part3: -1, pocket: 1, part11: -1 };
/** Painting order where solids overlap: castings first, then what sits in them. */
const LATE = ['bolts', 'fillPlug', 'fusePlug', 'drain173', 'holes'];

export function createSectionFill(cutPlanes) {
  const back = counter(THREE.BackSide, THREE.IncrementWrapStencilOp, cutPlanes);
  const front = counter(THREE.FrontSide, THREE.DecrementWrapStencilOp, cutPlanes);
  const planes = new THREE.Group(); // world space, moves with the cutting planes
  const quads = [];
  for (const lying of [false, true]) {
    const g = new THREE.PlaneGeometry(6, 0.5).translate(0, 0.25, 0);
    if (lying) g.rotateX(Math.PI / 2);
    quads.push(g);
  }
  const fills = new Map();  // component id + colour → { meshes, material }

  function fillFor(id, color) {
    const key = `${id}|${color}`;
    let f = fills.get(key);
    if (f) return f;
    const order = 2 + fills.size * 0.01 + (LATE.includes(id) ? 0.5 : 0);
    const material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uHatch: { value: HATCH[id] || 0 } },
      vertexShader: /* glsl */`
        varying vec3 vW;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uHatch; varying vec3 vW;
        void main() {
          float u = (vW.x + uHatch * (vW.y + vW.z)) / 0.0085;
          float d = abs(fract(u) - 0.5), w = fwidth(u);
          float line = uHatch == 0.0 ? 0.0 : (1.0 - smoothstep(0.05, 0.05 + 1.2 * w, d)) * clamp(1.2 - 2.0 * w, 0.0, 1.0);
          gl_FragColor = vec4(uColor * (1.0 - 0.42 * line), 1.0);
        }`,
      side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
      stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp,
    });
    for (const g of quads) {
      const q = new THREE.Mesh(g, material);
      q.renderOrder = order + 0.004;
      q.frustumCulled = false;
      q.raycast = () => {};
      planes.add(q);
    }
    f = { id, order, material, base: material.uniforms.uColor.value.clone(), meshes: [] };
    fills.set(key, f);
    return f;
  }

  /** Register a closed solid. Returns its back-face mesh, which also serves for picking the cut face. */
  function addSolid(mesh, id, color) {
    const f = fillFor(id, color);
    let pick = null;
    for (const [mat, dz] of [[back, 0], [front, 0.002]]) {
      let c;
      if (mesh.isInstancedMesh) {
        c = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count);
        c.instanceMatrix = mesh.instanceMatrix;
        c.computeBoundingSphere();
      } else c = new THREE.Mesh(mesh.geometry, mat);
      c.renderOrder = f.order + dz;
      c.visible = false;
      if (mat === back) { pick = c; Object.assign(c.userData, { componentId: id, isCap: true, order: f.order }); } else c.raycast = () => {};
      mesh.add(c);
      f.meshes.push(c);
    }
    return pick;
  }

  const blue = new THREE.Color(0x2f7fe0);
  return {
    planes, addSolid,
    setVisible(on) {
      planes.visible = on;
      planes.position.set(0, cutPlanes[0].constant, cutPlanes[1].constant);
      for (const f of fills.values()) for (const m of f.meshes) m.visible = on;
    },
    highlight(id) {
      for (const f of fills.values()) f.material.uniforms.uColor.value.copy(f.base).lerp(blue, f.id === id ? 0.6 : 0);
    },
  };
}
